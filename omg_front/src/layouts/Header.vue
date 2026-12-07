<template>
 <header class="omg-header">
  <div class="nav-shell">
   <router-link :to="user.user_auth===0?'/admin':'/'" class="brand"><span class="brand-mark">OMG</span><span>OUR MOVIE GLITZ</span></router-link>
   <nav aria-label="주 메뉴" v-if="user.user_auth!==0"><router-link to="/movielist">영화</router-link><router-link to="/moviebooking">예매</router-link><router-link to="/eventlist">이벤트</router-link></nav>
   <nav aria-label="회원 메뉴" class="account">
    <template v-if="user.user_auth===0 || user.user_auth===1"><button type="button" @click="logout">로그아웃</button><router-link :to="user.user_auth===0?'/admin':'/mypagemain/'+user.user_no">{{ user.user_auth===0?'관리자':'마이페이지' }}</router-link></template>
    <template v-else><router-link to="/login">로그인</router-link><router-link to="/join">회원가입</router-link></template>
    <router-link to="/help/notice">고객센터</router-link>
   </nav>
  </div>
 </header>
</template>
<script>
import axios from 'axios';
import { mapMutations } from 'vuex';
export default {
    computed:{
        user() {
            return this.$store.state.user;       
        },        
    },
    methods: {
        ...mapMutations(['setUser']),
        gotohelp() {
            this.$router.push({ path: '/help/notice'});
        },
        async logout(){
            try {
                await axios.post('http://localhost:3000/auth/logout',{}, {withCredentials:true});
                this.setUser({ user_id: '', user_no: '', user_auth: '', user_del:'', user_age:'' });
                this.$router.push('/login');
            } catch { this.$swal('서버 로그아웃에 실패했습니다. 다시 시도해 주세요.'); }
        }
    }
}
</script>
<style scoped>
.omg-header{background:#101621;color:#f4f6fa;border-bottom:1px solid #354156}.nav-shell{max-width:1240px;margin:auto;padding:18px 24px;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}.omg-header a,.omg-header button{color:#f4f6fa;font:inherit;text-decoration:none}.brand{display:flex;align-items:center;gap:10px;font-size:.75rem!important;letter-spacing:.1em}.brand-mark{background:#f5cb6b;color:#17130a;border-radius:8px;padding:7px 10px;font-weight:900;font-size:1.2rem}.omg-header nav{display:flex;flex-wrap:wrap;gap:18px;align-items:center}.omg-header nav a,.omg-header button{padding:8px 0;min-height:40px;background:none;border:0}.omg-header .router-link-active{color:#f5cb6b}.account{font-size:.86rem}@media(max-width:700px){.nav-shell{padding:12px 16px;gap:8px}.omg-header nav{gap:16px}.account{width:100%}}
</style>