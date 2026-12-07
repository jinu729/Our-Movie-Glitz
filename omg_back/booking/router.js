const express = require('express');
const {transition,expireDue}=require('./lifecycle');
const {access}=require('../auth/session');
const positive=n=>Number.isSafeInteger(n)&&n>0;
const fail=(status,message)=>Object.assign(new Error(message),{status});
function createBookingRouter(db){
 const router=express.Router();
 const pool=db.promise();
 const auth=access(db).requireUser;
 router.post('/book',auth,async(req,res)=>{
  const {movie_no,cinema_no,date,time,seatNumbers}=req.body||{};
  if(!positive(movie_no)||!positive(cinema_no)||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||typeof time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)||!Array.isArray(seatNumbers)||seatNumbers.length<1||seatNumbers.length>8||!seatNumbers.every(positive)||new Set(seatNumbers).size!==seatNumbers.length)return res.status(400).json({code:400,message:'예매 정보를 확인해 주세요.'});
  const ids=[...seatNumbers].sort((a,b)=>a-b);
  let conn;
  try{
   await expireDue(pool);
   conn=await pool.getConnection();await conn.beginTransaction();
   const [screens]=await conn.execute('SELECT screen_no FROM screen WHERE sc_movie_no=? AND sc_cinema_no=? AND screen_date=? AND screen_starttime=? AND TIMESTAMP(screen_date,screen_starttime)>DATE_ADD(UTC_TIMESTAMP(),INTERVAL 9 HOUR) FOR UPDATE',[movie_no,cinema_no,date,time]);
   if(screens.length!==1)throw fail(409,'예매 가능한 상영 회차가 아닙니다.');
   const screen=screens[0].screen_no;
   const [movies]=await conn.execute('SELECT movie_price FROM movie WHERE movie_no=? FOR UPDATE',[movie_no]);
   const price=movies[0]?.movie_price;
   if(!Number.isSafeInteger(price)||price<=0||price*ids.length>2147483647)throw fail(409,'영화 가격을 확인할 수 없습니다.');
   const marks=ids.map(()=>'?').join(',');
   const [seats]=await conn.execute('SELECT seat_no,seat_name,seat_reserve FROM seat WHERE seat_screen_no=? AND seat_cinema_no=? AND seat_no IN ('+marks+') ORDER BY seat_no FOR UPDATE',[screen,cinema_no,...ids]);
   if(seats.length!==ids.length||seats.some(s=>Number(s.seat_reserve)!==1))throw fail(409,'이미 예약되었거나 선택할 수 없는 좌석입니다.');
   const names=seats.map(s=>s.seat_name).join(',');
   if(names.length>100||new Set(seats.map(s=>s.seat_name)).size!==ids.length)throw fail(409,'좌석 정보를 확인해 주세요.');
   const total=price*ids.length;
   const [ticket]=await conn.execute("INSERT INTO ticket (ticket_total_price,ticket_date,ticket_time,ticket_user_no,ticket_movie_no,ticket_seat,ti_se_cinema_no,ticket_cnt,booking_status,expires_at) VALUES (?,?,?,?,?,?,?,?,'HOLD',LEAST(DATE_ADD(UTC_TIMESTAMP(),INTERVAL 10 MINUTE),DATE_SUB(TIMESTAMP(?,?),INTERVAL 9 HOUR)))",[total,date,time,req.identity.user_no,movie_no,names,cinema_no,ids.length,date,time]);
   for(const id of ids)await conn.execute('INSERT INTO booking_seat (seat_no,ticket_no,screen_no) VALUES (?,?,?)',[id,ticket.insertId,screen]);
   const [updated]=await conn.execute('UPDATE seat SET seat_reserve=0 WHERE seat_screen_no=? AND seat_reserve=1 AND seat_no IN ('+marks+')',[screen,...ids]);
   if(updated.affectedRows!==ids.length)throw fail(409,'좌석 예약 충돌');
   await conn.commit();
   res.status(201).json({code:201,ticket_no:ticket.insertId,total_price:total,seat_count:ids.length});
  }catch(e){
   if(conn)await conn.rollback().catch(()=>{});
   const status=e.status||(['ER_DUP_ENTRY','ER_LOCK_DEADLOCK','ER_LOCK_WAIT_TIMEOUT'].includes(e.code)?409:500);
   res.status(status).json({code:status,message:e.status?e.message:status===409?'좌석 예약 충돌. 다시 선택해 주세요.':'예매 처리 오류'});
  }finally{if(conn)conn.release();}
 });
 router.get('/payment/:ticket_no',auth,async(req,res)=>{
  try{
   const id=Number(req.params.ticket_no);if(!positive(id))return res.sendStatus(400);
   await transition(pool,id,req.identity.user_no,'expire');
   const [rows]=await pool.execute("SELECT t.booking_status,DATE_FORMAT(t.expires_at,'%Y-%m-%dT%H:%i:%sZ') AS expires_at,t.ticket_no,t.ticket_total_price,t.ticket_date,t.ticket_time,t.ticket_cnt,t.ticket_movie_no,t.ticket_seat,t.ti_se_cinema_no,t.ticket_user_no,m.movie_title,u.user_name,u.user_phone FROM ticket t JOIN movie m ON m.movie_no=t.ticket_movie_no JOIN user u ON u.user_no=t.ticket_user_no WHERE t.ticket_no=? AND t.ticket_user_no=?",[id,req.identity.user_no]);
   if(!rows.length)return res.status(404).json({code:404,message:'티켓을 찾을 수 없습니다.'});
   res.json(rows);
  }catch{res.status(500).json({code:500,message:'티켓 조회 오류'});}
 });
 for(const action of ['pay','cancel'])router.post('/booking/:ticket_no/'+action,auth,async(req,res)=>{
  try{
   const id=Number(req.params.ticket_no);
   if(!positive(id))return res.status(400).json({code:400,message:'예약 번호 오류'});
   const result=await transition(pool,id,req.identity.user_no,action);
   res.status(result.code).json(result);
  }catch{res.status(500).json({code:500,message:'예약 처리 오류'});}
 });
 return router;
}
module.exports=createBookingRouter;
