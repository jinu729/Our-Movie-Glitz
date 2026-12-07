<template>
 <main class="omg-cinema"><div class="omg-shell"><p class="omg-kicker">Reservation · 01</p><h1>영화 예매</h1>
 <ol class="omg-steps"><li aria-current="step">1. 상영 일정</li><li>2. 좌석 선택</li><li>3. 결제</li></ol>
 <div class="booking-grid">
  <section class="omg-panel"><h2>01 영화</h2><div class="choices" @scroll="handleScroll"><button v-for="movie in movies" :key="movie.movie_no" :class="{selected:selectedMovie && selectedMovie.movie_no===movie.movie_no}" :aria-pressed="!!selectedMovie && selectedMovie.movie_no===movie.movie_no" @click="selectMovie(movie)">{{movie.movie_title}} · {{movie.movie_age===1?'전체':movie.movie_age}}</button></div><button :disabled="loading" @click="fetchMovies">영화 더 보기</button></section>
  <section class="omg-panel"><h2>02 상영관</h2><div class="choices"><button v-for="cinema in cinemas" :key="cinema.cinema_no" :class="{selected:selectedCinema && selectedCinema.cinema_no===cinema.cinema_no}" :aria-pressed="!!selectedCinema && selectedCinema.cinema_no===cinema.cinema_no" @click="selectCinema(cinema)">{{cinema.cinema_name}}</button><p v-if="!cinemas.length" class="omg-muted">영화를 먼저 선택하세요.</p></div></section>
  <section class="omg-panel"><h2>03 날짜</h2><div class="choices"><button v-for="date in availableDates" :key="date.screen_date" :class="{selected:selectedDate===date}" :aria-pressed="selectedDate===date" @click="selectDate(date)">{{date.screen_date}}</button><p v-if="!availableDates.length" class="omg-muted">상영관을 먼저 선택하세요.</p></div></section>
  <section class="omg-panel"><h2>04 시간</h2><div class="choices"><button v-for="time in times" :key="time" :class="{selected:selectedTime===time}" :aria-pressed="selectedTime===time" @click="selectTime(time)">{{time}}</button><p v-if="!times.length" class="omg-muted">날짜를 먼저 선택하세요.</p></div></section>
 </div><div class="omg-panel summary"><div><strong>{{selectedMovie?selectedMovie.movie_title:'영화를 선택하세요'}}</strong><p class="omg-muted">{{selectedCinema?selectedCinema.cinema_name:''}} {{selectedDate?selectedDate.screen_date:''}} {{selectedTime||''}}</p></div><button class="omg-primary" :disabled="!selectedMovie||!selectedCinema||!selectedDate||!selectedTime" @click="goToSeatSelection">좌석 선택으로 이동</button></div>
 </div></main>
</template>
  
  <script>
  import axios from 'axios';
  import moment from 'moment-timezone';
  
  export default {
    data() {
        return {
            // activeStep: 1, // 현재 활성화된 단계 (1: 영화, 2: 날짜, 3: 상영관, 4: 시간, 5: 좌석)
            movie_no: null,
            limit: 10,
            offset: 0,
            loading: false,
            movies: [], // 영화 목록
            cinemas: [], // 상영관 목록
            availableDates: [], // 상영가능 날짜 목록
            times: [], // 상영가능 시간 목록
            // seats: [], // 좌석 목록
            selectedMovie: null, // 선택된 영화
            selectedCinema: null, // 선택된 상영관
            selectedDate: null, // 선택된 날짜
            selectedTime: null, // 선택된 시간
            // selectedSeats: [], // 선택된 좌석 목록
            // today: new Date().toISOString().split('T')[0],
            // tomorrow: new Date(new Date().setDate(new Date().getDate() + 1)).toISOString().split('T')[0],
            // currentHour: new Date().getHours(), // 현재 시간 (24시간제)
            scrollHandler: null, // 스크롤 핸들러
        };
    },
  
    created() {
        this.fetchMovies();
        // 컴포넌트가 생성될 때 movie_no 값을 설정
        this.movie_no = this.$route.params.movie_no || null;
  
        //movie_no가 설정되면 fetchAvailableDates 함수 호출
        if(this.movie_no) {
            this.fetchAvailableDates();
        }
    },
  
    computed: {
        // dates() {
        //     return this.availableDates.filter(date => new Date(date) >= new Date(this.tomorrow));
        // },
        // validTimes() {
        //     if (this.selectedDate === this.today) {
        //         // const currentHour = new Date().getHours();
        //         return this.times.filter(time => {
        //             const [startTime] = time.split(' - ');
        //             const startHour = parseInt(startTime.split(':')[0]);
        //             return startHour > this.currentHour;
        //         });
        //     }
        //     return this.times;
        // },
    },
  
    mounted() {
        this.fetchMovies(); // 컴포넌트가 마운트 될 때, 영화 목록을 가져옴
    },
  
    methods: {
        fetchMovies() {
            if (this.loading) return; // 요청 중이면 반환
            this.loading = true; // 로딩 시작
            axios.get(`http://localhost:3000/movie/movies`, {
                params: {
                    limit: this.limit,
                    offset: this.offset,
                }
            })
            .then(results => {
                this.movies = [...this.movies, ...results.data];
                this.offset += this.limit;
                
                this.loading = false; // 로딩 종료
            }).catch(error => {
                console.error('영화를 불러오는 중 오류가 발생했습니다.', error);
                this.loading = false; // 오류 발생시에도 로딩 종료
            });
        },
        handleScroll(event) {
            // if (!this.selectedMovie) {
            //     console.error('선택된 영화가 없습니다.');
            //     return;
            // }
            // if (!this.movie_no) {
            //     console.error('무비넘버가 스크롤 될 때 찾을 수 없음');
            //     return;
            // }
            // const container = event.target;
            // if (container.scrollHeight - container.scrollTop <= container.clientHeight + 10) {
            //     this.fetchMovies();
            //     this.fetchAvailableDates();
            // if (this.loading || !this.selectedMovie) return;

            const container = event.target;

            if (this.loading) return; // 요청 중이면 반환
            // 스크롤이 끝에 가까워졌을 때만 추가 데이터를 로드
            if(container.scrollHeight - container.scrollTop <= container.clientHeight + 10) {
                // this.fetchMovies();
            }
        },
        selectMovie(movie) {
            this.selectedMovie = movie;
            this.movie_no = movie.movie_no;
            // console.log('Fetching cinemas for movie no:', this.movie_no);

            this.cinemas=[]; this.availableDates=[]; this.times=[];
            this.fetchCinemas();
            this.resetSelections(['selectedCinema', 'selectedDate', 'selectedTime']);
            this.selectedCinema = null; // 영화 선택 시 상영관 초기화
            this.selectedDate = null;
            this.selectedTime = null;

            // console.log('Selected cinema after reset:', this.selectedCinema);
            // console.log('Selected date after reset:', this.selectedDate);
            // console.log('Selected time after reset:', this.selectedTime);
            // this.currentStep = 2;
            },
        fetchCinemas() {
            axios.post(`http://localhost:3000/movie/cinemas`, {
                movie_no: this.selectedMovie.movie_no
            }) 
            .then(results => {
                this.cinemas = results.data;
                // 현재 상영관이 없는 영화는 알럿 띄움
                if (this.cinemas.length === 0) {
                    this.$swal('현재 상영 중이지 않은 영화입니다.');
                } else {
                    this.currentStep = 2;
                }
            }).catch(error => {
                console.error('상영관 정보를 불러올 수 없습니다.', error);
                this.$swal('상영관 정보를 불러올 수 없습니다.');
            });
        },
        selectCinema(cinema) {
            this.selectedCinema = cinema;
            this.availableDates=[]; this.times=[];
            this.resetSelections(['selectedDate', 'selectedTime']);
            this.fetchAvailableDates();
            // this.currentStep = 3;
        },
        fetchAvailableDates() {
            if(!this.selectedMovie || !this.selectedCinema) {
                console.error('선택된 영화 또는 상영관이 없습니다.');
                return;
            }
            const movieNo = this.movie_no;
            if (!movieNo) {
                console.error('무비넘버 언디파인드');
                return;
            }
            axios.post(`http://localhost:3000/movie/availableDates`, {
                movie_no: this.selectedMovie.movie_no,
                cinema_no: this.selectedCinema.cinema_no
            }).then(results => {
                // console.log('rerererer', results);
                this.availableDates = results.data.map(date => {
                // 날짜를 Asia/Seoul 타임존으로 변환하여 사용
                return {
                    ...date,
                    screen_date: moment.tz(date.screen_date, 'UTC').tz('Asia/Seoul').format('YYYY-MM-DD')
                };
            });
            if (this.availableDates.length === 0) {
                this.$swal('해당 영화의 상영 일정이 없습니다.');
                this.currentStep = 2;
            } else {
                this.currentStep = 3;
            }
            }).catch(error => {
                console.error('상영 날짜를 불러오는 중 오류가 발생했습니다.', error);
                this.$swal('상영 날짜를 불러오는 중 오류가 발생했습니다.');
            });
        },
        selectDate(date) {
            // 날짜 저장하고 다음 단계 이동
            this.selectedDate = date;
            this.selectedTime=null; this.times=[];
            this.fetchAvailableTimes();
        },
        fetchAvailableTimes() {
            console.log(this.selectedDate);

            let dateValue;
                if (typeof this.selectedDate === 'object' && this.selectedDate !== null) {
                    // this.selectedDate가 객체일 경우, 해당 객체의 날짜 속성을 추출합니다.
                    dateValue = this.selectedDate.screen_date ? this.selectedDate.screen_date.split('T')[0] : null;
                } else {
                    // this.selectedDate가 객체가 아닐 경우, 문자열로 처리합니다.
                    dateValue = this.selectedDate.toString().split('T')[0];
                }
                console.log("dateValue:--------->",dateValue);
            axios.post(`http://localhost:3000/movie/availableTimes`, {
                movie_no: this.selectedMovie.movie_no,
                cinema_no: this.selectedCinema.cinema_no,
                date: dateValue //this.selectedDate.date로 date 속성을 직접 전달하는 것이 아니라 selectedDate에서 가져와야 됨
            }).then(results => {
                console.log('rerererer', results);
                this.times = results.data;
                // console.log('rerererere', results.data);
                if (this.times.length === 0) {
                    this.$swal('해당 영화의 상영 일정이 없습니다.');
                    this.currentStep = 3;
                } else {
                    this.currentStep = 4;
                }
            }).catch(error => {
                console.error('상영 시간을 불러오는 중 오류가 발생했습니다.', error);
                this.$swal('상영 시간을 불러오는 중 오류가 발생했습니다.');
            });
        },
        selectTime(time) {
            // 시간 저장, 다음 단계 이동
            this.selectedTime = time;
            // this.fetchSeats();
            // this.currentStep = 5;
        },
  
        goToSeatSelection() {
            // 예매 전(좌석선택 전) 로그인여부 체크
            if (!this.$store.state.user.user_no) {
                this.$swal ('로그인 후 이용 가능합니다.');
                this.$router.push('/login'); // 로그인 페이지로 리다이렉트
                return;
            }

            // 현재 사용자의 나이 가져오기
            const userBirthdate = this.$store.state.user.user_age; // 'YYYY-MM-DD' 형식
            const userBirthdateMoment = moment(userBirthdate, 'YYYY-MM-DD');
            const currentAge = moment().diff(userBirthdateMoment, 'years'); // 현재 나이 계산

            // 선택된 영화의 나이 등급
            const movieAge = this.selectedMovie.movie_age;

            // 사용자의 나이가 영화이 나이 등급 이상인지 확인
            if (currentAge < movieAge) {
                this.$swal(`이 영화는 ${movieAge}세 이상 관람 가능합니다.`);
                return;
            }


            if (!this.selectedMovie || !this.selectedCinema || !this.selectedDate || !this.selectedTime) return;
            const movie_data = {
                movie_no: this.selectedMovie.movie_no,
                cinema_no: this.selectedCinema.cinema_no,
                date: this.selectedDate.screen_date ? this.selectedDate.screen_date.split('T')[0] : this.selectedDate.toString().split('T')[0],
                time: this.selectedTime,
            };
            this.$store.commit('setMovie_r', movie_data);
            this.$router.push({
                name: 'SeatSelection',
                // params: {
                //     movie_no: this.selectedMovie.movie_no,
                //     cinema_no: this.selectedCinema.cinema_no,
                //     date: this.selectedDate.toString().split('T')[0],
                //     time: this.selectedTime,
                // },
            });
            this.currentStep = 5;
        },
        resetSelections(fields) {
            fields.forEach(field => {
                this[field] = null;
            });
            this.$nextTick(() => {
                this.$forceUpdate();
            });
        }
        // fetchSeats() {
        //     axios.post(`http://localhost:3000/seats`, {
        //         cinema_no: this.selectCinema.cinema_no
        //     }).then(results => {
        //         this.seats = results.data;
        //     });
        // },
        // selectSeat(seat) {
        //     // 좌석 선택 저장 또는 선택 해제
        //     if (this.selectedSeats.includes(seat.seat_no)) { // this.selectedSeats : 사용자가 현재 선택한 좌석 목록(배열) => incluses(seat)메서드로 배열에 seat가 포함되어있는지 확인
        //         // 만약 seat가 배열에 포함되어 있다면, 사용자가 이미 해당 좌석을 선택한 상태라는 의미
        //         this.selectedSeats = this.selectedSeats.filter(s => s !== seat.seat_no); // s : 배열의 각 요소, s !== seat는 현재요소 s가 seat와 같지 않을 경우에만 true 반환
        //         // 따라서 filter 메서드는 seat와 같은 요소를 제외한 새로운 배열을 반환 => 선택 해제하려는 좌석을 배열에서 제거하는 역할
        //     } else {
        //         this.selectedSeats.push(seat.seat_no); // seat가 this.selectedSeats 배열에 포함되어 있지 않은 경우에 실행
        //         // push 메서드는 배열의 끝에 새로운 요소를 추가 => 사용자가 해당 좌석을 선택했음을 나타냄
        //     }
        // },
        // previousStep() {
        //     // 이전 단계로 돌아가기
        //     this.currentStep--;
        // },
        // nextStep() {
        //     this.currentStep++;
        // },
        
        // bookTickets() {
        //     const bookingDetails = {
        //         movie_no: this.selectedMovie.movie_no,
        //         cinema_no: this.selectedCinema.cinema_no,
        //         date: this.selectedDate.toString().split('T')[0],
        //         user_no: this.$store.state.user.user_no,
        //         time: this.selectedTime,
        //         // seate: this.selectedSeats.map(seat => seat.seat_no),
        //         total_price: this.selectedMovie.movie_price * this.selectedSeats.length,
        //     };
  
        //     axios.post(`http://localhost:3000/movie/book`, bookingDetails).then((results) => {
        //         alert(results.data.message);
        //     }).catch(() => {
        //         alert('예매 중 오류가 발생했습니다.');
        //     });
        // },
    },

  };
  </script>
  
  <style scoped>
.booking-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.booking-grid h2{font-size:1.15rem;margin-bottom:16px}.choices{display:flex;flex-direction:column;gap:8px;max-height:320px;overflow:auto;margin-bottom:12px}.choices button{text-align:left;overflow-wrap:anywhere}.summary{margin-top:20px;display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap}.summary p{margin:0}@media(max-width:900px){.booking-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:540px){.booking-grid{grid-template-columns:1fr}.choices{max-height:220px}.summary button{width:100%}}
</style>