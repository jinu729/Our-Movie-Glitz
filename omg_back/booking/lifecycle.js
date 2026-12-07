// All lifecycle transitions lock the ticket before changing its allocations.
async function release(conn,id,status){
 const [alloc]=await conn.execute('SELECT seat_no,screen_no FROM booking_seat WHERE ticket_no=? ORDER BY seat_no FOR UPDATE',[id]);
 for(const a of alloc)await conn.execute('UPDATE seat SET seat_reserve=1 WHERE seat_no=? AND seat_screen_no=?',[a.seat_no,a.screen_no]);
 await conn.execute('DELETE FROM booking_seat WHERE ticket_no=?',[id]);
 await conn.execute('UPDATE ticket SET booking_status=? WHERE ticket_no=?',[status,id]);
}
async function transition(pool,id,user,action){
 let conn;
 try{
  conn=await pool.getConnection();await conn.beginTransaction();
  const [rows]=await conn.execute('SELECT ticket_no,ticket_user_no,ticket_total_price,booking_status,expires_at<=UTC_TIMESTAMP() AS expired FROM ticket WHERE ticket_no=? FOR UPDATE',[id]);
  const t=rows[0];
  if(!t||(user!==null&&t.ticket_user_no!==user)){await conn.rollback();return {code:404,message:'예약을 찾을 수 없습니다.'};}
  let status=t.booking_status;
  if(status==='HOLD'&&t.expired){await release(conn,id,'EXPIRED');status='EXPIRED';}
  else if(status==='HOLD'&&action==='cancel'){await release(conn,id,'CANCELLED');status='CANCELLED';}
  else if(status==='HOLD'&&action==='pay'){
   await conn.execute('INSERT INTO mock_payment(ticket_no,amount,paid_at) VALUES (?,?,UTC_TIMESTAMP())',[id,t.ticket_total_price]);
   await conn.execute("UPDATE ticket SET booking_status='PAID',payment=1 WHERE ticket_no=?",[id]);status='PAID';
  }
  await conn.commit();
  const ok=action==='pay'?status==='PAID':action==='cancel'?status==='CANCELLED':true;
  return {code:ok?200:409,ticket_no:id,booking_status:status,total_price:t.ticket_total_price,message:ok?'처리 완료':'현재 예약 상태에서는 처리할 수 없습니다.'};
 }catch(e){if(conn)await conn.rollback().catch(()=>{});throw e;}finally{if(conn)conn.release();}
}
async function expireDue(pool){
 const [rows]=await pool.query("SELECT ticket_no FROM ticket WHERE booking_status='HOLD' AND expires_at<=UTC_TIMESTAMP() ORDER BY ticket_no LIMIT 100");
 for(const row of rows)await transition(pool,row.ticket_no,null,'expire');
}
module.exports={transition,expireDue};
