<template>
 <main class="omg-cinema">
  <section class="hero">
   <video src="../videos/영화1.mp4" autoplay muted playsinline loop aria-hidden="true"></video>
   <div class="hero-content"><p class="omg-kicker">NOW SHOWING · OUR MOVIE GLITZ</p><h1>오늘, 영화 한 편.</h1><h2>파일럿</h2><p>하루 아침에 인생 추락한 스타 파일럿<br>제 2의 인생 이륙 준비 중!</p><div class="hero-actions"><router-link class="omg-button omg-primary" to="/moviebooking">지금 예매하기</router-link><router-link v-if="movie_no && movie_no.movie_no" class="omg-button" :to="'/moviedetail/'+movie_no.movie_no">상세보기</router-link></div></div>
  </section>
  <div class="omg-shell">
   <p class="omg-kicker">Discover films</p><h2>취향에 맞는 영화</h2>
   <section v-for="(tag,index) in tags" :key="tag"><div class="omg-section-head"><h3>{{ tag }}</h3><router-link to="/movielist">전체 보기 →</router-link></div><div class="omg-poster-grid"><router-link v-for="movie in movielists[index]" :key="movie.movie_no" class="omg-poster" :to="'/moviedetail/'+movie.movie_no" @click="moviecnt(movie.movie_no)"><img :src="getImagePath(movie.movie_img0)" :alt="movie.movie_title+' 포스터'" loading="lazy"><div class="omg-poster-copy"><strong>{{ movie.movie_title }}</strong><span class="omg-muted">{{ movie.review_rate ? '★ '+movie.review_rate : '평점 정보 없음' }}</span></div></router-link></div><p v-if="!movielists[index].length" class="omg-empty">표시할 영화가 없습니다.</p></section>
   <div class="omg-section-head"><h2>이벤트</h2><router-link to="/eventlist">전체 보기 →</router-link></div><div class="event-grid"><router-link v-for="event in limitedEventlists" :key="event.event_no" class="omg-panel" :to="'/eventDetail/'+event.event_no" @click="eventcnt(event.event_no)"><img :src="getImagePath2(event.event_img1)" :alt="event.event_title"><h3>{{event.event_title}}</h3><p class="omg-muted">{{event.event_startdate}} ~ {{event.event_enddate}}</p></router-link></div>
  </div>
 </main>
</template>

<script>
import axios from 'axios';

export default {
  data() {
    return {
      tags: ['액션', '가족', '로맨스', '공포', '코미디'], // 태그 배열
      movielists: [[], [], [], [], []], // 태그별 영화 목록 배열
      eventlists: [],
      movie_no:{},
    };
  },
  created() {
    this.tags.forEach((tag, index) => {
      this.fetchMovielist(tag, index);
    }),
    this.fechEventlist();
    this.getMainTitle();
  },
  computed: {
  limitedEventlists() {
    return this.eventlists.slice(0, 4); // 최대 4개의 요소만 반환
  }
},
  methods: {
    fetchMovielist(tag, index) {
      axios.get(`http://localhost:3000/movie/movielist/${tag}`)
        .then(response => {
          console.log(`Movies fetched for tag ${tag}:`, response.data);
          this.movielists[index] = response.data; // movielists 배열에 데이터 설정
        })
        .catch(error => {
          console.error(`Error fetching movielist for tag ${tag}:`, error);
        });
    },
    fechEventlist() {
      axios.get(`http://localhost:3000/user/maineventlist`)
      .then(response => {
        console.log('Events feched forasdas:', response.data);
        this.eventlists = response.data;
      })
      .catch(error => {
          console.error('Error fetching movielist for tag :', error);
        });
    },
    async moviecnt(movie_no){
      console.log('asdasdsadasdasdasdsadsa',movie_no);
      try {
        await axios.post(`http://localhost:3000/movie/mainmoviecnt`,{movie_no :movie_no});
        console.log(`영화 번호 ${movie_no}의 조회수가 증가했습니다.`);
      } catch (error) {
        console.error(`영화 번호 ${movie_no}의 조회수 증가 중 오류 발생:`, error);
      }
    },
    async eventcnt(event_no){
      console.log('asdasdsadasdasdasdsadsa',event_no);
      try {
        await axios.post(`http://localhost:3000/user/maineventcnt`,{event_no :event_no});
        console.log(`이벤트 번호 ${event_no}의 조회수가 증가했습니다.`);
      } catch (error) {
        console.error(`이벤트 번호 ${event_no}의 조회수 증가 중 오류 발생:`, error);
      }
    },
    getImagePath(imageName) {
      return(`https://image.tmdb.org/t/p/w500/${imageName}`);
    },
    getImagePath2(imageName) {
      return require(`../../../omg_back/uploads/event/${imageName}`);
      // D:\이젠\OMG\Our-Moive-Glitz\omg_back\uploads\event
    },

    async getMainTitle(){
      const response = await axios.post(`http://localhost:3000/movie/searchmain`)
      this.movie_no = response.data[0];
      console.log('movie_no>>>>',this.movie_no);
      
    }
  },
};
</script>

<style scoped>
.hero{position:relative;min-height:420px;display:flex;align-items:center;isolation:isolate;overflow:hidden}.hero video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}.hero:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(13,17,26,.96),rgba(13,17,26,.45)),linear-gradient(0deg,#0d111a,transparent 40%);z-index:-1}.hero-content{width:100%;max-width:1240px;margin:auto;padding:64px clamp(16px,5vw,60px)}.hero-actions{display:flex;gap:12px;flex-wrap:wrap}.event-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}.event-grid img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;margin-bottom:14px}@media(prefers-reduced-motion:reduce){.hero video{display:none}}
</style>