const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const {sessionMiddleware,originGuard,access}=require('../auth/session');
const createRouter=require('../auth/router');
const {hash,verify}=require('../auth/password');
const mysql=require('mysql2/promise');

test('MySQL-backed authentication, session lifecycle and authorization',async()=>{
 assert.equal(process.env.DB_NAME,'omg_ci');
 assert.equal(process.env.DB_HOST,'127.0.0.1');
 const db=mysql.createPool({host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME,...require('../auth/mysql-security')() });
 const callbackDb=db.pool;
 const app=express();
 app.use(express.json());
 app.use(sessionMiddleware('ci-only-secret-32-characters-minimum-not-production'));
 app.use(originGuard('http://localhost:8081'));
 app.use('/auth',createRouter(callbackDb));
 app.get('/admin-check',access(callbackDb).admin,(req,res)=>res.json({ok:true}));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const base='http://127.0.0.1:'+server.address().port;
 let cookie='';
 const call=async(path,body,opts={})=>{
  const headers={'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...opts.headers};
  const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
  return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')};
 };
 const account={user_id:'testuser01',user_pwd:'Test123!',user_name:'Test User',user_phone:'010-1234-5678',user_gender:'M',user_age:'1999-01-01'};
 try{
  await db.query('CREATE TABLE user (user_no INT AUTO_INCREMENT PRIMARY KEY,user_id VARCHAR(50),user_pwd VARCHAR(255),user_age DATE,user_name VARCHAR(30),user_gender CHAR(1),user_phone VARCHAR(30),user_auth TINYINT DEFAULT 1,user_del TINYINT DEFAULT 1,UNIQUE KEY uq_user_id(user_id)) ENGINE=InnoDB');
  assert.equal((await call('/auth/me')).status,401);
  assert.equal((await call('/auth/join',{...account,user_pwd:'weak'})).status,400);
  const race=await Promise.all(Array.from({length:4},()=>call('/auth/join',account)));
  assert.deepEqual(race.map(x=>x.status).sort(),[200,409,409,409]);
  const [rows]=await db.query('SELECT user_pwd FROM user WHERE user_id=?',[account.user_id]);
  assert.equal(rows.length,1);assert.notEqual(rows[0].user_pwd,account.user_pwd);assert.equal(await verify(account.user_pwd,rows[0].user_pwd),true);
  assert.equal((await call('/auth/login',{user_id:account.user_id,user_pwd:'wrong'})).status,401);
  const l=await call('/auth/login',account);assert.equal(l.status,200);assert.ok(!('user_pwd' in l.data));assert.match(l.cookie,/HttpOnly/i);assert.match(l.cookie,/SameSite=Lax/i);
  cookie=l.cookie.split(';')[0];assert.equal((await call('/auth/me')).data.user_id,account.user_id);
  assert.equal((await call('/admin-check')).status,403);
  assert.equal((await call('/auth/logout',{}, {headers:{Origin:'https://untrusted.example'}})).status,403);
  await db.query('UPDATE user SET user_auth=0 WHERE user_id=?',[account.user_id]);assert.equal((await call('/admin-check')).status,200);
  await db.query('UPDATE user SET user_del=0 WHERE user_id=?',[account.user_id]);assert.equal((await call('/auth/me')).status,403);
  assert.equal((await call('/auth/login',account)).status,403);
  assert.equal((await call('/auth/logout',{})).status,200);assert.equal((await call('/auth/me')).status,401);
  for(const p of ['findId','findPwd','kakao_set','kakao_login'])assert.equal((await call('/auth/'+p,{})).status,503);
  await db.query('INSERT INTO user (user_id,user_pwd) VALUES (?,?)',['legacy01','plaintext']);assert.equal((await call('/auth/login',{user_id:'legacy01',user_pwd:'plaintext'})).status,401);
 }finally{await new Promise(resolve=>server.close(resolve));await db.end();}
});
