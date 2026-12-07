const express=require('express');
const {validPassword,verify,hash}=require('./password');
const {COOKIE,unavailable,access}=require('./session');
const idValid=id=>typeof id==='string' && /^[A-Za-z0-9_.@-]{6,20}$/.test(id);
const ageValid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d&&d<new Date().toISOString().slice(0,10)&&d>='1900-01-01';
module.exports=function createRouter(db){
 const router=express.Router();
 const query=(sql,params)=>new Promise((resolve,reject)=>db.query(sql,params,(e,r)=>e?reject(e):resolve(r)));
 const fail=(res,status,message,code=status)=>res.status(status).json({code,message});
 const safe=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){if(e.code==='ER_DUP_ENTRY')return fail(res,409,'이미 존재하는 아이디입니다.');console.error('[auth] request failed');if(!res.headersSent)fail(res,500,'인증 처리 오류');}};
 // Bounded per-process IP limiter; distributed production rate limiting remains required.
 const attempts=new Map();
 const limit=(req,res,next)=>{
  const now=Date.now(), key=req.ip;
  for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
  if(!attempts.has(key)&&attempts.size>=10000)return fail(res,429,'잠시 후 다시 시도해 주세요.');
  const v=attempts.get(key)||{n:0,until:now+600000};v.n++;attempts.set(key,v);
  if(v.n>40)return fail(res,429,'잠시 후 다시 시도해 주세요.');next();
 };
 router.post('/id_check',limit,safe(async(req,res)=>{
  const {user_id}=req.body||{};if(!idValid(user_id))return fail(res,400,'아이디는 6~20자의 영문, 숫자 또는 허용 기호입니다.');
  const rows=await query('SELECT user_no FROM user WHERE user_id=? LIMIT 1',[user_id]);
  res.json({code:200,exists:rows.length>0});
 }));
 router.post('/join',limit,safe(async(req,res)=>{
  const {user_id,user_pwd,user_name,user_phone,user_gender,user_age}=req.body||{};
  if(!idValid(user_id)||!validPassword(user_pwd)||typeof user_name!=='string'||!user_name.trim()||user_name.trim().length>30||typeof user_phone!=='string'||!/^01[0-9]-\d{3,4}-\d{4}$/.test(user_phone)||!['M','F'].includes(user_gender)||!ageValid(user_age))return fail(res,400,'회원가입 입력값을 확인해 주세요.');
  if((await query('SELECT user_no FROM user WHERE user_id=? LIMIT 1',[user_id])).length)return fail(res,409,'이미 존재하는 아이디입니다.');
  await query('INSERT INTO user (user_id,user_pwd,user_age,user_name,user_gender,user_phone) VALUES (?,?,?,?,?,?)',[user_id,await hash(user_pwd),user_age,user_name.trim(),user_gender,user_phone]);
  res.json({code:200,message:'회원가입 성공'});
 }));
 router.post('/login',limit,safe(async(req,res)=>{
  const {user_id,user_pwd}=req.body||{};
  if(typeof user_id!=='string'||!user_id.trim()||user_id.length>50||typeof user_pwd!=='string'||!user_pwd||Buffer.byteLength(user_pwd,'utf8')>72)return fail(res,401,'로그인 정보를 확인해 주세요.');
  const rows=await query('SELECT user_no,user_id,user_pwd,user_name,user_auth,user_del,user_age FROM user WHERE user_id=?',[user_id]);
  const u=rows[0];if(rows.length!==1||!await verify(user_pwd,u?.user_pwd))return fail(res,401,'로그인 정보를 확인해 주세요.');
  if(Number(u.user_del)!==1)return fail(res,403,'정지된 계정입니다.',402);
  if(![0,1].includes(Number(u.user_auth)))return fail(res,403,'이용 권한을 확인해 주세요.');
  await new Promise((resolve,reject)=>req.session.regenerate(e=>e?reject(e):resolve()));
  const identity={user_no:u.user_no,user_id:u.user_id,user_name:u.user_name,user_auth:Number(u.user_auth),user_del:Number(u.user_del),user_age:u.user_age};
  req.session.user=identity;
  await new Promise((resolve,reject)=>req.session.save(e=>e?reject(e):resolve()));
  res.json({code:200,message:'로그인 성공',...identity});
 }));
 router.get('/me',access(db).requireUser,(req,res)=>res.json({code:200,...req.identity}));
 router.post('/logout',safe(async(req,res)=>{
  await new Promise((resolve,reject)=>req.session.destroy(e=>e?reject(e):resolve()));
  res.clearCookie(COOKIE,{path:'/',httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'});res.json({code:200});
 }));
 for(const p of ['/findId','/findPwd','/kakao_set','/kakao_login'])router.post(p,unavailable);
 return router;
};
