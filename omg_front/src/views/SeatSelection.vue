<template>
 <main class="omg-cinema"><div class="omg-shell"><p class="omg-kicker">Reservation · 02</p><h1>좌석 선택</h1><ol class="omg-steps"><li>1. 상영 일정</li><li aria-current="step">2. 좌석 선택</li><li>3. 결제</li></ol>
 <section class="omg-panel"><h2>관람 인원</h2><div class="people-buttons"><button v-for="num in 8" :key="num" :class="{selected:numSeats===num}" :aria-pressed="numSeats===num" :disabled="isBooking" @click="selectNumSeats(num)">{{num}}</button></div>
 <div class="legend"><span>□ 선택 가능</span><span class="chosen">■ 선택됨</span><span class="occupied">▨ 예약 불가</span></div><div class="screen">SCREEN</div>
 <div class="seat-scroll" tabindex="0" aria-label="좌석 배치, 필요 시 가로 스크롤"><div class="seat-map"><div v-for="row in seatRows" :key="row.label" class="seat-row"><span>{{row.label}}</span><button v-for="seat in row.seats" :key="seat.seat_no" :class="{selected:seat.selected,reserved:!seat.seat_reserve}" :disabled="!seat.seat_reserve||isBooking" :aria-label="seat.seat_name+' 좌석'" :aria-pressed="!!seat.selected" @click="selectSeat(seat)">{{seat.seat_name}}</button></div></div></div><p v-if="!seatRows.length" class="omg-empty">좌석 정보가 없습니다. 상영 일정을 다시 확인해 주세요.</p></section>
 <div class="omg-panel summary"><div><strong>{{selectedSeats.length}} / {{numSeats}}석 선택</strong><p class="omg-muted">{{selectedSeats.map(s=>s.seat_name).join(', ') || '좌석을 선택하세요'}}</p></div><button class="omg-primary" :disabled="isBooking||selectedSeats.length!==numSeats" @click="confirmBooking">{{isBooking?'예약 처리 중…':'예약 및 결제 이동'}}</button></div><router-link to="/moviebooking">← 상영 일정 다시 선택</router-link>
 </div></main>
</template>

<script>
import axios from 'axios';

export default {
  data() {
    return {
      movie_no: this.$route.params.movie_no,
      cinema_no: this.$route.params.cinema_no,
      date: this.$route.params.date,
      time: this.$route.params.time,
      user_no: this.$store.state.user.user_no,
      seats: [],
      seatRows: [],
      selectedSeats: [],
      numSeats: 1,
      ticket_no: {},
      seatName: [],
      isBooking: false // 예약 진행 상태를 나타내는 변수
    };
  },
  created() {
      this.fetchSeats();
  },

  computed:{
      user() {
          return this.$store.state.user;       
      }, 
      movie_r(){
        return this.$store.state.movie_r;
      },
             
  }, // store에 저장된 값을 불러옴

  methods: {
      formatDate(date) {
          const d = new Date(date);
          return d.toISOString().split('T')[0];
      },
      async fetchSeats() {
        console.log("aaaaaaaa", this.$store.state.movie_r);
        try {
          const res = await axios('http://localhost:3000/movie/seats', {
              method: 'POST', // Use POST method
              headers: {
                  'Content-Type': 'application/json' // Set content type to JSON
              },
              data : ({
                  movie_no: this.$store.state.movie_r.movie_no,
                  cinema_no: this.$store.state.movie_r.cinema_no,
                  date: this.$store.state.movie_r.date,
                  time: this.$store.state.movie_r.time
              })
          });

            console.log("response:", res);
            
            if (res.status !== 200) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }
            
            this.seats = res.data;
            console.log("this.seats: ------->",this.seats);
            console.log("res.data: ------->",res.data);
            this.processSeats();
        } catch (error) {
            console.error('좌석 선택 에러', error);
        }
    },
      processSeats() { // 좌석 배치 : 배열을 받아서 다시 배열로 뿌려주는 메소드
        console.log('Processing seats:', this.seats);
        const rows = {};

        this.seats.forEach(seat => {
            const rowLabel = seat.seat_name.charAt(0); // charAt(0) : 첫글자를 가져오기 위해
            if (!rows[rowLabel]) {
                rows[rowLabel] = { label: rowLabel, seats: [] };
            }
            rows[rowLabel].seats.push(seat);
        });

        this.seatRows = Object.values(rows);
      },
      selectSeat(seat) {
          if (seat.seat_reserve) {
              // 선택된 좌석의 수가 numSeats 미만일 때만 선택 상태를 변경
              if (seat.selected) {
                  // 이미 선택된 좌석 클릭 시 선택 해제
                  seat.selected = false;
                  this.selectedSeats = this.selectedSeats.filter(s => s.seat_no !== seat.seat_no);
              } else if (this.selectedSeats.length < this.numSeats) {
                  // 좌석 선택 (선택된 좌석 수가 numSeats 미만일 때)
                  seat.selected = true;
                  this.selectedSeats.push(seat);
              }
          }
      },
      selectNumSeats(num) {
          this.numSeats = num;
          // 선택된 좌석 초기화
          this.selectedSeats.forEach(seat => seat.selected = false);
          this.selectedSeats = [];
      },

      // selectTicketNo() {
      //       axios.post(`http://localhost:3000/movie/ticketNo`, selectTicketNo)
      //       .then(results => {
      //       console.log('티켓 넘버 꺼내옴');
      //       // window.location.href =`http://localhost:8081/payment`
      //     })
      //     .catch(error => {
      //       console.error('티켓 넘버 정보확인 오류', error);
      //     });
      //     },

      async confirmBooking() {
        if(this.isBooking)return;
        if(this.selectedSeats.length!==this.numSeats){this.$swal('선택된 좌석의 수가 인원수와 맞지 않습니다.');return;}
        this.isBooking=true;
        try{
          const m=this.$store.state.movie_r;
          const response=await axios.post('http://localhost:3000/movie/book',{movie_no:Number(m.movie_no),cinema_no:Number(m.cinema_no),date:m.date,time:m.time,seatNumbers:this.selectedSeats.map(s=>Number(s.seat_no))},{withCredentials:true});
          this.selectedSeats=[];
          await this.$router.push('/payment/'+response.data.ticket_no);
        }catch(error){
          this.selectedSeats=[];
          await this.fetchSeats();
          this.$swal(error.response?.data?.message||'예매에 실패했습니다.');
        }finally{this.isBooking=false;}
      },
  }
};
</script>

<style scoped>
.people-buttons,.legend{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.legend{color:var(--omg-muted);gap:20px;font-size:.85rem}.chosen{color:var(--omg-accent)}.occupied{color:#aab5c6}.screen{max-width:620px;margin:30px auto 24px;text-align:center;letter-spacing:.2em;background:linear-gradient(#44516a,#1c2638);border-top:3px solid #c7d4ec;border-radius:60% 60% 8px 8px;padding:12px;color:#fff}.seat-scroll{overflow-x:auto;padding:8px}.seat-map{width:max-content;margin:0 auto}.seat-row{display:flex;align-items:center;gap:6px;margin-bottom:8px}.seat-row>span{width:24px;color:var(--omg-muted)}.seat-row button{width:48px;min-height:44px;padding:4px;font-size:.8rem}.seat-row .reserved{background:repeating-linear-gradient(135deg,#293345,#293345 5px,#1b2433 5px,#1b2433 10px);color:#aab5c6}.summary{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin:20px 0}.summary p{margin:0}@media(max-width:540px){.summary button{width:100%}.seat-map{margin:0}}
</style>