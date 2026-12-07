<template>
 <main class="omg-cinema"><div class="omg-shell payment-page"><p class="omg-kicker">Reservation · 03</p><ol class="omg-steps"><li>1. 상영 일정</li><li>2. 좌석 선택</li><li aria-current="step">3. 결제</li></ol>
  <h1>예매 확인 · 모의 결제</h1>
  <p>실제 결제 및 카드 정보 입력은 없습니다.</p>
  <p v-if="error" role="alert">{{ error }}</p>
  <section v-if="ticket" class="omg-panel">
   <h2>{{ ticket.movie_title }}</h2>
   <p>좌석 {{ ticket.ticket_seat }} · {{ ticket.ticket_cnt }}명</p>
   <p>상영 시간 {{ ticket.ticket_time }}</p>
   <p>예약 상태: {{ labels[ticket.booking_status] || ticket.booking_status }}</p>
   <p v-if="ticket.booking_status==='HOLD'">남은 시간 {{ minutes }}:{{ seconds }}</p>
   <h3>{{ Number(ticket.ticket_total_price).toLocaleString('ko-KR') }}원</h3>
   <button class="omg-primary" :disabled="busy || ticket.booking_status!=='HOLD' || remaining===0" @click="act('pay')">모의 결제</button>
   <button :disabled="busy || ticket.booking_status!=='HOLD'" @click="act('cancel')">예약 취소</button>
  </section>
  <router-link to="/">홈으로</router-link>
 </div></main>
</template>
<script>
import axios from 'axios';
export default {
 data(){return {ticket:null,busy:false,error:'',now:Date.now(),timer:null,labels:{HOLD:'예약 대기',PAID:'결제 완료',EXPIRED:'시간 만료',CANCELLED:'취소 완료',LEGACY:'기존 예약'}}},
 computed:{
  remaining(){return Math.max(0,Math.ceil((Date.parse(this.ticket?.expires_at||'')-this.now)/1000)||0)},
  minutes(){return String(Math.floor(this.remaining/60)).padStart(2,'0')},
  seconds(){return String(this.remaining%60).padStart(2,'0')}
 },
 async mounted(){await this.load();this.timer=setInterval(()=>{this.now=Date.now();if(this.ticket?.booking_status==='HOLD'&&this.remaining===0&&!this.busy)this.load()},1000)},
 beforeUnmount(){clearInterval(this.timer)},
 methods:{
  async load(){try{const r=await axios.get('http://localhost:3000/movie/payment/'+this.$route.params.ticket_no,{withCredentials:true});this.ticket=r.data[0]}catch{this.error='예약 정보를 불러올 수 없습니다.'}},
  async act(action){if(this.busy)return;this.busy=true;this.error='';try{await axios.post('http://localhost:3000/movie/booking/'+this.$route.params.ticket_no+'/'+action,{},{withCredentials:true})}catch(e){this.error=e.response?.data?.message||'예약 처리 실패'}finally{await this.load();this.busy=false}}
 }
}
</script>
<style scoped>
.payment-page{max-width:780px;min-height:65vh}.payment-page section{margin:24px 0}.payment-page h3{font-size:2rem;margin:24px 0;color:var(--omg-accent)}.payment-page button{margin:4px 8px 4px 0}.payment-page [role=alert]{color:#ffb4ac}@media(max-width:480px){.payment-page button{width:100%;margin:5px 0}}
</style>
