<template>
 <main class="omg-cinema"><div class="omg-shell">
  <p class="omg-kicker">Movie collection</p><div class="omg-section-head"><h1>영화 목록</h1><label>정렬 <select id="sort_movie" @change="sortoption"><option value="enddate">개봉마감순</option><option value="ranking">평점순</option></select></label></div>
  <div class="omg-poster-grid"><router-link v-for="movie in pagingData" :key="movie.movie_no" :to="'/moviedetail/'+movie.movie_no" class="omg-poster"><img :src="getImagePath(movie.movie_img0)" :alt="movie.movie_title+' 포스터'" loading="lazy"><div class="omg-poster-copy"><strong>{{ movie.movie_title }}</strong><p class="omg-muted">★ {{ movie.review_rate || 0 }}/5</p><small>{{ String(movie.movie_startdate || '').split('T')[0] }}</small></div></router-link></div>
  <p v-if="!pagingData.length" class="omg-empty">표시할 영화가 없습니다.</p>
  <nav class="pagination" aria-label="영화 목록 페이지"><button :disabled="currentPageGroup===1" @click="prevPageGroup">이전</button><button v-for="page in currentGroupPages" :key="page" :class="{selected:page===currentPage}" :aria-current="page===currentPage?'page':undefined" @click="changePage(page)">{{page}}</button><button :disabled="currentPageGroup===pageGroups.length" @click="nextPageGroup">다음</button></nav><button @click="gototop">맨 위로</button>
 </div></main>
</template>
<script>
import axios from 'axios';


export default {
    data() {
        return {
            movie: [],
            currentPage:1,
            itemsPerPage:12,
            currentPageGroup: 1,
        };
    },
    created() {
        this.getMovieList('enddate');
    },
    computed:{
        startIndex() {
            return (this.currentPage - 1) * this.itemsPerPage;
        },
        pagingData(){
            const start = (this.currentPage -1) * this.itemsPerPage;
            const end = start + this.itemsPerPage;
            return this.movie.slice(start, end);
        },
        totalPages(){
            return Math.ceil(this.movie.length / this.itemsPerPage);
        },
        pageGroups(){
            const groups = [];
            for (let i = 1; i<=this.totalPages; i +=10){
                groups.push({
                    start: i,
                    end: Math.min(i+9, this.totalPages),
                });
            }
            return groups;
        },
        currentGroupPages(){
            const group = this.pageGroups[this.currentPageGroup - 1];
            if(group){
                return Array.from({ length: group.end - group.start + 1}, (_, i) => group.start + i);
            }
            return[];
        },
    },
    methods: {
        //title,movie_startdate, reviw_rate(avg), movie_img0
        async getMovieList(endpoint){
            try{
                const res = await axios.post(`http://localhost:3000/movie/${endpoint}`);
                const data = res.data;
                this.movie = data;
                console.log('movielist:----->',this.movie);
            } catch(err){
                console.error('영화 리스트를 불러오는 도중 에러 발생', err);
                
            }
        },
        getImagePath(imageName) {
            return(`https://image.tmdb.org/t/p/w200/${imageName}`);
        },
        changePage(page){
            if(page > 0 && page <= this.totalPages){
                this.currentPage = page;
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        },
        prevPage(){
            if(this.currentPage > 1 ){
                this.changePage(this.currentPage - 1);
            }
        },
        nextPage(){
            if(this.currentPage < this.totalPages) {
                this.changePage(this.currentPage + 1);
            }
        },
        prevPageGroup(){
            if(this.currentPageGroup > 1){
                this.currentPageGroup--;
                this.changePage(this.pageGroups[this.currentPageGroup - 1 ].start);
            }
        },
        nextPageGroup(){
            if(this.currentPageGroup < this.pageGroups.length){
                this.currentPageGroup ++;
                this.changePage(this.pageGroups[this.currentPageGroup - 1].start)
            }
        },
        sortoption(movie) {
            const selectedValue = movie.target.value;
            this.getMovieList(selectedValue);
        },
        gototop() {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    }
}
</script>
<style scoped>
.pagination{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:30px 0}.omg-section-head label{display:flex;align-items:center;gap:10px}.omg-poster-copy p{margin:0}
</style>