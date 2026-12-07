const session=require('express-session');
const COOKIE='omg.sid';
function sessionMiddleware(secret){
 if(typeof secret!=='string'||secret.length<32) throw Error('COOKIE_SECRET must have at least 32 characters');
 return session({name:COOKIE,secret,resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:3600000}});
}
const originGuard=origin=>(req,res,next)=>{
 if(!['GET','HEAD','OPTIONS'].includes(req.method) && req.headers.origin && req.headers.origin!==origin) return res.status(403).json({code:403,message:'허용되지 않은 요청입니다.'});
 next();
};
const unavailable=(req,res)=>res.status(503).json({code:503,success:false,message:'안전한 본인 확인 기능 개선 후 이용할 수 있습니다.'});
function access(db){
 const query=(sql,params)=>new Promise((resolve,reject)=>db.query(sql,params,(e,r)=>e?reject(e):resolve(r)));
 const requireUser=async(req,res,next)=>{
  try{
   const id=req.session?.user?.user_no;
   if(!Number.isInteger(id)||id<1)return res.status(401).json({code:401,message:'로그인이 필요합니다.'});
   const rows=await query('SELECT user_no,user_id,user_name,user_auth,user_del,user_age FROM user WHERE user_no=?',[id]);
   const u=rows[0];
   if(!u||Number(u.user_del)!==1||![0,1].includes(Number(u.user_auth)))return res.status(403).json({code:403,message:'이용 권한을 확인해 주세요.'});
   req.identity={user_no:u.user_no,user_id:u.user_id,user_name:u.user_name,user_auth:Number(u.user_auth),user_del:Number(u.user_del),user_age:u.user_age};
   next();
  }catch{res.status(500).json({code:500,message:'인증 처리 오류'});}
 };
 const admin=(req,res,next)=>requireUser(req,res,()=>req.identity.user_auth===0?next():res.status(403).json({code:403,message:'관리자 권한이 필요합니다.'}));
 return {requireUser,admin};
}
module.exports={COOKIE,sessionMiddleware,originGuard,unavailable,access};
