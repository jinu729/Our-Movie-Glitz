const express = require('express');
const {sessionMiddleware,originGuard,access,unavailable}=require('./auth/session');
const db=require('./db');
const cors = require('cors');
const app = express();
const dotenv = require('dotenv');

// 환경 변수를 로드합니다.
dotenv.config({ path: require('path').join(__dirname, '.env') });

if (!process.env.COOKIE_SECRET) {
    throw new Error('Missing required environment variable: COOKIE_SECRET');
}


app.use(cors({      // cors 설정을 해줘야 front 서버와 통신 가능
    origin: 'http://localhost:8081',
    credentials: true,
}));

app.use(sessionMiddleware(process.env.COOKIE_SECRET));
app.use(originGuard('http://localhost:8081'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const authRouter = require('./routes/auth.js');
const userRouter = require('./routes/user.js');
const movieRouter = require('./routes/movie.js');
const adminRouter = require('./routes/admin.js');
const storeRouter = require('./routes/store.js');

app.use('/auth', authRouter);
// Disable legacy password writes and deletion pending verified reauthentication.
app.use('/user',(req,res,next)=>{
 if(['/verify-password','/delete-user','/update','/canclemovie'].includes(req.path.toLowerCase().replace(/\/+$/,'')))return unavailable(req,res);
 next();
},userRouter);
app.use('/movie',require('./booking/router')(db));
app.use('/movie',(req,res,next)=>{
 const p=req.path.toLowerCase().replace(/\/+$/,'');
 if(['/book','/reserve','/cancelreservation','/ticketno','/saveinfo','/orderpay','/applycoupon','/canclecoupon','/canclepay','/outofpayment','/getcoupons'].includes(p)||p.startsWith('/payment/'))return unavailable(req,res);

 if(['/upload','/moviecheck','/createmovie'].includes(p))return access(db).admin(req,res,next);
 next();
},movieRouter);
// Public read-only notice/FAQ routes retain their original contract.
const publicAdmin=new Set(['GET /noticelist','GET /faqlist','GET /notice/:id','GET /event/:id','POST /incrementnoticecnt']);
app.use('/admin',(req,res,next)=>{
 const p=req.path.replace(/^\/(notice|event)\/[^/]+$/,'/$1/:id');
 if(publicAdmin.has(req.method+' '+p))return next();
 if(['/deletescreen','/deleteuser'].includes(p.toLowerCase().replace(/\/+$/,'')))return unavailable(req,res);
 return access(db).admin(req,res,next);
},adminRouter);
app.use('/store', storeRouter);

// 테스트 라우트 추가


  


// Sweep persisted holds; no client-side page exit can release a paid seat.
let sweeping=false;
const sweep=async()=>{if(sweeping)return;sweeping=true;try{await require('./booking/lifecycle').expireDue(db.promise());}catch{console.error('Booking expiry sweep failed');}finally{sweeping=false;}};
setInterval(sweep,30000).unref();
app.listen(3000, function() {
    console.log('Server Running at http://localhost:3000');
});