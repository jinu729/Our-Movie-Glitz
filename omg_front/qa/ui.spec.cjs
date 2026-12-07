const {test,expect}=require('@playwright/test');
const widths=[{name:'desktop',width:1440,height:900},{name:'tablet',width:768,height:1024},{name:'mobile',width:375,height:812}];
const titles=['파일럿','별빛의 여행','푸른 바다','도시의 밤','마지막 여름','시간의 문'];
const movies=titles.map((title,i)=>({movie_no:i+1,movie_title:title,movie_img0:'demo-'+i+'.svg',movie_startdate:'2026-12-01',movie_enddate:'2099-01-01',movie_age:12,movie_tag:'액션',movie_price:17000,review_rate:4.5,movie_director:'테스트 감독',movie_actor:'테스트 배우',movie_comment:'포트폴리오 검증을 위한 가상의 영화 소개입니다.'}));
const seats=Array.from({length:30},(_,i)=>({seat_no:i+1,seat_name:'ABC'[Math.floor(i/10)]+(i%10+1),seat_reserve:[3,4,25].includes(i)?0:1}));
const user={user_no:1,user_id:'demo',user_name:'테스트 회원',user_auth:1,user_del:1,user_age:'1990-01-01'};
async function prepare(page){
 let status='HOLD',posted=[];
 const cors={'access-control-allow-origin':'http://localhost:8081','access-control-allow-credentials':'true','access-control-allow-headers':'content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
 await page.addInitScript(u=>localStorage.setItem('vuex',JSON.stringify({user:u,re_like:true})),user);
 await page.route('https://**/*',r=>r.abort());
 await page.route('https://image.tmdb.org/**',async route=>{
  const n=Number(route.request().url().match(/demo-(\d+)/)?.[1]||0);
  const color=['#31465e','#55403e','#28556a','#434768','#6e5133','#305647'][n%6];
  await route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><rect width="400" height="600" fill="'+color+'"/><circle cx="200" cy="230" r="120" fill="#f5cb6b" opacity=".25"/><path d="M0 500L180 240 400 500Z" fill="#101621" opacity=".8"/><text x="200" y="480" fill="white" font-size="26" text-anchor="middle">OMG · DEMO '+(n+1)+'</text></svg>'});
 });
 await page.route('http://localhost:3000/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname;
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
  let data=[],code=200;
  if(path.startsWith('/movie/movielist/')||['/movie/movies','/movie/enddate','/movie/ranking'].includes(path))data=movies;
  else if(path==='/movie/searchmain'||path==='/movie/movie/1')data=[movies[0]];
  else if(path==='/movie/getmoviereview')data=[{review_no:1,user_name:'테스트회원',review_rate:5,review_report:0,review_date:'2026-12-07',review_like:2,review_comment:'화면 검증용 관람 후기입니다.'}];
  else if(path==='/movie/cinemas')data=[{cinema_no:1,cinema_name:'1관'}];
  else if(path==='/movie/availableDates')data=[{screen_date:'2099-01-01'}];
  else if(path==='/movie/availableTimes')data=['18:00:00','20:30:00'];
  else if(path==='/movie/seats')data=seats;
  else if(path==='/movie/book'){posted.push(req.postDataJSON());data={ticket_no:42,total_price:34000};code=201;status='HOLD';}
  else if(path==='/movie/payment/42')data=[{ticket_no:42,movie_title:'파일럿',ticket_seat:'A1,A2',ticket_cnt:2,ticket_time:'18:00:00',ticket_total_price:34000,booking_status:status,expires_at:new Date(Date.now()+590000).toISOString()}];
  else if(path==='/movie/booking/42/pay'){status='PAID';data={booking_status:status};}
  else if(path==='/movie/booking/42/cancel'){status='CANCELLED';data={booking_status:status};}
  else if(path==='/auth/me')data=user;
  await route.fulfill({status:code,headers:cors,contentType:'application/json',body:JSON.stringify(data)});
 });
 return posted;
}
async function capture(page,name,heading){
 await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
 await page.evaluate(()=>document.fonts.ready);
 const unnamed=await page.locator('main button:not([disabled])').evaluateAll(bs=>bs.filter(b=>!(b.getAttribute('aria-label')||b.textContent.trim())).length);
 expect(unnamed,'unnamed buttons '+name).toBe(0);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
 expect(overflow,'document overflow '+name).toBe(false);
 await page.screenshot({path:'qa-captures/'+name+'.png',fullPage:true,animations:'disabled'});
}
for(const device of widths)test(device.name+' six screens and booking flow',async({browser})=>{
 const context=await browser.newContext({viewport:{width:device.width,height:device.height},reducedMotion:'reduce',locale:'ko-KR'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const posted=await prepare(page);
 await page.goto('http://localhost:8081/');
 await expect(page.locator('.omg-poster').first()).toBeVisible();
 await capture(page,device.name+'-01-home','오늘, 영화 한 편.');
 await page.getByRole('navigation',{name:'주 메뉴'}).getByRole('link',{name:'영화',exact:true}).click();
 await expect(page.locator('.omg-poster').first()).toBeVisible();
 await capture(page,device.name+'-02-list','영화 목록');
 await page.locator('.omg-poster').first().click();
 await expect(page.locator('.detail_title')).toHaveText('파일럿');
 await capture(page,device.name+'-03-detail','상세 설명');
 await page.getByRole('button',{name:'예매하기',exact:true}).click();
 await page.getByRole('button',{name:'파일럿 · 12',exact:true}).click();
 await page.getByRole('button',{name:'1관',exact:true}).click();
 await page.getByRole('button',{name:'2099-01-01',exact:true}).click();
 await page.getByRole('button',{name:'18:00:00',exact:true}).click();
 await capture(page,device.name+'-04-booking','영화 예매');
 await page.getByRole('button',{name:'좌석 선택으로 이동'}).click();
 await page.getByRole('button',{name:'2',exact:true}).click();
 await expect(page.getByRole('button',{name:'A4 좌석',exact:true})).toBeDisabled();
 const a1=page.getByRole('button',{name:'A1 좌석',exact:true});await a1.focus();await expect(a1).toBeFocused();await page.keyboard.press('Enter');await expect(a1).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'A2 좌석',exact:true}).click();
 await capture(page,device.name+'-05-seats','좌석 선택');
 await page.getByRole('button',{name:'예약 및 결제 이동'}).click();
 await expect(page.getByText('34,000원',{exact:true})).toBeVisible();
 await capture(page,device.name+'-06-payment','예매 확인 · 모의 결제');
 expect(posted).toHaveLength(1);expect(posted[0].seatNumbers).toEqual([1,2]);expect(posted[0].total_price).toBeUndefined();
 await page.getByRole('button',{name:'모의 결제',exact:true}).click();
 await expect(page.getByText('예약 상태: 결제 완료')).toBeVisible();
 await expect(page.getByRole('button',{name:'모의 결제',exact:true})).toBeDisabled();
 expect(errors).toEqual([]);
 await context.close();
});
