const test=require('node:test'),assert=require('node:assert/strict'),express=require('express'),mysql=require('mysql2');
const {sessionMiddleware}=require('../auth/session');
const create=require('../booking/router');
test('real MySQL concurrent booking, price, ownership and rollback',async()=>{
 assert.equal(process.env.DB_NAME,'omg_ci');assert.equal(process.env.DB_HOST,'127.0.0.1');
 const db=mysql.createPool({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,...require('../auth/mysql-security')() });const p=db.promise();
 const app=express();app.use(express.json());app.use(sessionMiddleware('ci-only-secret-32-characters-minimum-not-production'));
 // Test-only login shim: production login and session lifecycle are verified in auth.test.cjs.
 app.post('/test-login',(req,res)=>{req.session.user={user_no:req.body.id};res.json({ok:true});});
 app.use('/movie',create(db));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const base='http://127.0.0.1:'+server.address().port;
 const call=async(path,body,cookie)=>{const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')};};
 try{
  // auth test runs first in the same isolated database.
  await p.query("INSERT INTO user (user_id,user_name,user_auth,user_del) VALUES ('booking01','Test A',1,1),('booking02','Test B',1,1)");
  const [users]=await p.query("SELECT user_no FROM user WHERE user_id IN ('booking01','booking02') ORDER BY user_id");
  for(const sql of [
   'CREATE TABLE movie (movie_no INT PRIMARY KEY,movie_price INT,movie_title VARCHAR(100)) ENGINE=InnoDB',
   'CREATE TABLE screen (screen_no INT PRIMARY KEY,sc_movie_no INT,sc_cinema_no INT,screen_date DATE,screen_starttime TIME) ENGINE=InnoDB',
   'CREATE TABLE seat (seat_no INT PRIMARY KEY,seat_screen_no INT,seat_cinema_no INT,seat_name VARCHAR(10),seat_reserve TINYINT) ENGINE=InnoDB',
   'CREATE TABLE ticket (ticket_no INT AUTO_INCREMENT PRIMARY KEY,ticket_total_price INT,ticket_date DATETIME,ticket_time TIME,ticket_user_no INT,ticket_movie_no INT,ticket_seat VARCHAR(100),ti_se_cinema_no INT,ticket_cnt INT,payment INT DEFAULT 0) ENGINE=InnoDB'
  ])await p.query(sql);
  const fs=require('node:fs'),path=require('node:path');
  const migration=fs.readFileSync(path.join(__dirname,'../../sql/booking-v2.sql'),'utf8').split('\n').filter(l=>!l.startsWith('--')).join('\n');
  for(const sql of migration.split(';').map(s=>s.trim()).filter(Boolean))await p.query(sql);
  const v3=fs.readFileSync(path.join(__dirname,'../../sql/booking-v3.sql'),'utf8').split('\n').filter(l=>!l.startsWith('--')).join('\n');
  for(const sql of v3.split(';').map(s=>s.trim()).filter(Boolean))await p.query(sql);
  await p.query("INSERT INTO movie VALUES (1,17000,'CI movie')");
  await p.query("INSERT INTO screen VALUES (1,1,1,'2099-01-01','15:00:00'),(2,1,1,'2099-01-01','18:00:00')");
  await p.query("INSERT INTO seat VALUES (1,1,1,'A1',1),(2,1,1,'A2',1),(3,2,1,'A1',1),(4,1,1,'A3',1)");
  const cookies=[];for(const u of users)cookies.push((await call('/test-login',{id:u.user_no})).cookie.split(';')[0]);
  const body={movie_no:1,cinema_no:1,date:'2099-01-01',time:'15:00:00',seatNumbers:[1],user_no:999,total_price:1};
  assert.equal((await call('/movie/book',body)).status,401);
  assert.equal((await call('/movie/book',{...body,seatNumbers:[1,1]},cookies[0])).status,400);
  assert.equal((await call('/movie/book',{...body,seatNumbers:[2,3]},cookies[0])).status,409);
  const results=await Promise.all(Array.from({length:8},(_,i)=>call('/movie/book',body,cookies[i%2])));
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409,409,409,409,409,409,409]);
  const winner=results.findIndex(r=>r.status===201),ticket=results[winner].data;
  assert.equal(ticket.total_price,17000);
  const [rows]=await p.query('SELECT * FROM ticket');assert.equal(rows.length,1);assert.equal(rows[0].ticket_user_no,users[winner%2].user_no);
  assert.equal((await call('/movie/payment/'+ticket.ticket_no,undefined,cookies[1-winner%2])).status,404);
  assert.equal((await call('/movie/payment/'+ticket.ticket_no,undefined,cookies[winner%2])).status,200);
  assert.equal((await call('/movie/book',{...body,seatNumbers:[1,2]},cookies[0])).status,409);
  const [s]=await p.query('SELECT seat_reserve FROM seat WHERE seat_no=2');assert.equal(s[0].seat_reserve,1);
  // Force failure after ticket insert using the unique seat ownership constraint.
  await p.query('UPDATE seat SET seat_reserve=1 WHERE seat_no=1');
  assert.equal((await call('/movie/book',body,cookies[0])).status,409);
  const [count]=await p.query('SELECT COUNT(*) AS n FROM ticket');assert.equal(count[0].n,1);
  assert.equal((await call('/movie/book',{...body,time:'18:00:00',seatNumbers:[3]},cookies[1])).status,201);
  const multi=await call('/movie/book',{...body,seatNumbers:[2,4]},cookies[0]);assert.equal(multi.status,201);
  const owner=cookies[winner%2],other=cookies[1-winner%2],id=ticket.ticket_no;
  assert.equal((await call('/movie/booking/'+id+'/pay',{},other)).status,404);
  const payments=await Promise.all(Array.from({length:6},()=>call('/movie/booking/'+id+'/pay',{amount:1},owner)));
  assert.ok(payments.every(x=>x.status===200&&x.data.booking_status==='PAID'));
  const [paid]=await p.query('SELECT * FROM mock_payment WHERE ticket_no=?',[id]);assert.equal(paid.length,1);assert.equal(paid[0].amount,17000);
  assert.equal((await call('/movie/booking/'+id+'/cancel',{},owner)).status,409);
  const mid=multi.data.ticket_no;
  await p.query('UPDATE ticket SET expires_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 SECOND) WHERE ticket_no=?',[mid]);
  assert.equal((await call('/movie/booking/'+mid+'/pay',{},cookies[0])).status,409);
  const [freed]=await p.query('SELECT seat_reserve FROM seat WHERE seat_no IN (2,4)');assert.ok(freed.every(x=>x.seat_reserve===1));
  const next=await call('/movie/book',{...body,seatNumbers:[2,4]},cookies[1]);assert.equal(next.status,201);
  assert.equal((await call('/movie/booking/'+next.data.ticket_no+'/cancel',{},cookies[1])).status,200);
  const [remaining]=await p.query('SELECT COUNT(*) AS n FROM booking_seat WHERE ticket_no=?',[next.data.ticket_no]);assert.equal(remaining[0].n,0);
  // Phase 6: malformed input, ownership, simultaneous pay/cancel, and direct sweeper.
  for(const bad of [{movie_no:'1'},{date:'2099-02-30'},{time:'25:00'},{seatNumbers:[]},{seatNumbers:[-1]},{seatNumbers:Array.from({length:9},(_,i)=>i+1)}]){
   assert.equal((await call('/movie/book',{...body,...bad},cookies[0])).status,400);
  }
  assert.equal((await call('/movie/booking/999999/pay',{},cookies[0])).status,404);
  assert.equal((await call('/movie/booking/'+id+'/pay',{})).status,401);
  const race=await call('/movie/book',{...body,seatNumbers:[2]},cookies[0]);assert.equal(race.status,201);
  const rid=race.data.ticket_no;
  assert.equal((await call('/movie/booking/'+rid+'/cancel',{},cookies[1])).status,404);
  const pair=await Promise.all(['pay','cancel'].map(a=>call('/movie/booking/'+rid+'/'+a,{},cookies[0])));
  assert.deepEqual(pair.map(x=>x.status).sort(),[200,409]);
  const [state]=await p.query('SELECT booking_status FROM ticket WHERE ticket_no=?',[rid]);
  const [payRows]=await p.query('SELECT COUNT(*) AS n FROM mock_payment WHERE ticket_no=?',[rid]);
  const [seatState]=await p.query('SELECT seat_reserve FROM seat WHERE seat_no=2');
  assert.equal(payRows[0].n,state[0].booking_status==='PAID'?1:0);
  assert.equal(seatState[0].seat_reserve,state[0].booking_status==='PAID'?0:1);
  const due=await call('/movie/book',{...body,seatNumbers:[4]},cookies[0]);assert.equal(due.status,201);
  await p.query('UPDATE ticket SET expires_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 SECOND) WHERE ticket_no=?',[due.data.ticket_no]);
  await require('../booking/lifecycle').expireDue(p);
  await require('../booking/lifecycle').expireDue(p);
  const [expired]=await p.query('SELECT booking_status FROM ticket WHERE ticket_no=?',[due.data.ticket_no]);assert.equal(expired[0].booking_status,'EXPIRED');
  const [restored]=await p.query('SELECT seat_reserve FROM seat WHERE seat_no=4');assert.equal(restored[0].seat_reserve,1);
 }finally{await new Promise(r=>server.close(r));await p.end();}
});
