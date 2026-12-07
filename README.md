# Our Movie Glitz (OMG)

**영화 조회 및 단계별 예매 플랫폼**

`2024.07.17 – 2024.08.20` · 7인 팀 프로젝트 · 개발 완료

영화를 조회하고 상영관, 날짜, 시간, 좌석을 선택하여 예매하는 웹 서비스입니다.

[팀 원본 저장소](https://github.com/eunmi12/Our-Movie-Glitz) · [개발자 프로필](https://github.com/jinu729)

## My Contribution

| 담당 기능 | 구현 내용 |
| --- | --- |
| 공통 UI | 헤더·푸터 구현 및 Vue 컴포넌트 전환 |
| 사용자 인증 | 일반 로그인, 회원가입, 카카오 소셜 로그인, 아이디·비밀번호 찾기 |
| 영화 조회 | 영화 목록 및 상세 화면 |
| 단계별 예매 | 영화·상영관·날짜·시간·좌석 선택 흐름 |
| 상태 관리 | Vuex를 통한 사용자 정보 및 예매 정보 전달 |

팀 전체 기능과 개인 담당 범위를 구분하여 작성했습니다.

## Tech Stack

| Frontend | Backend | Database |
| --- | --- | --- |
| Vue 3, Vue Router, Vuex, Axios, HTML/CSS, Bootstrap | Node.js, Express, express-session | MySQL |

## Architecture

```mermaid
flowchart LR
    U[사용자] --> F[Vue 3 / Vuex]
    F -->|Axios HTTP| B[Express REST API]
    B --> D[(MySQL)]
```

## Implementation Highlights

### 01 · 공통 컴포넌트 및 사용자 인증

[Header.vue](omg_front/src/layouts/Header.vue)와 [Footer.vue](omg_front/src/layouts/Footer.vue)를 공통 레이아웃으로 구성하고 사용자 인증 화면과 연동합니다.

- [로그인](omg_front/src/views/Login.vue) · [회원가입](omg_front/src/views/Join.vue)
- [아이디 찾기](omg_front/src/views/FindId.vue) · [비밀번호 찾기](omg_front/src/views/FindPw.vue)

### 02 · 단계별 예매 및 상태 관리

[MovieBooking.vue](omg_front/src/views/MovieBooking.vue)는 영화 선택 이후 상영관·날짜·시간을 조회하고, 상위 선택이 바뀌면 하위 선택을 초기화합니다. 예매 정보를 Vuex의 setMovie_r mutation으로 전달합니다.

[SeatSelection.vue](omg_front/src/views/SeatSelection.vue)는 좌석의 예약 상태 및 선택 인원수를 확인하고 예매 요청을 처리합니다.

```mermaid
flowchart LR
    A[영화] --> B[상영관]
    B --> C[날짜]
    C --> D[시간]
    D --> E[좌석]
    E --> F[예매 요청]
```

| API | 역할 |
| --- | --- |
| GET /movie/movies | 영화 조회 |
| POST /movie/cinemas | 상영관 조회 |
| POST /movie/availableDates | 상영 날짜 조회 |
| POST /movie/availableTimes | 상영 시간 조회 |
| POST /movie/seats | 좌석 조회 |
| POST /movie/book | 예매 요청 |

[영화 API 구현](omg_back/routes/movie.js) · [Vuex store](omg_front/src/store/index.js)

## Repository Structure

```text
Our-Movie-Glitz/
├── omg_front/   Vue 프런트엔드
│   └── src/     views, router, store, layouts
├── omg_back/    Express 서버 및 routes
└── sql/         DB 작업 파일 및 트리거
```

## Local Development

Node.js/npm 및 MySQL 환경이 필요합니다. SQL 작업 파일의 적용 순서와 DB 스키마를 검토하고, DB 접속 정보 및 세션 설정을 로컬 환경에 맞게 구성하세요. 인증 비밀값은 공개 저장소에 커밋하지 않습니다.

백엔드:
```bash
cd omg_back
npm install
npm start
```

프런트엔드 (별도 터미널):
```bash
cd omg_front
npm install
npm run serve
```

프런트엔드: http://localhost:8081 · API: http://localhost:3000

교육 과정 당시 코드로, 현재 환경에서의 재실행과 자동화 테스트는 별도 검증이 필요합니다.

## Development Evidence

- [개인 기여 커밋 예시 · 2024.08.14](https://github.com/eunmi12/Our-Movie-Glitz/commit/26270590e2581d587bf70dbfbc059cff7ebfeaa8)
- [영화 목록](omg_front/src/views/MovieList.vue) · [영화 상세](omg_front/src/views/MovieDetail.vue)
- [서버 진입점](omg_back/app.js)

## Improvements to Explore

환경변수 및 세션 보안 관리, 좌석 동시 예약 방지 검증, 예매 단계별 예외 처리, API 및 UI 자동화 테스트를 향후 개선 과제로 고려합니다. 실제 결제 연동이나 동시성 검증 완료를 의미하지 않습니다.

## Environment configuration

Before starting the backend, copy `omg_back/.env.example` to `omg_back/.env` and fill in the MySQL connection settings and a newly generated session secret. Use `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` locally to generate a session secret; do not commit it. Back up any existing local `db.js` before pulling the new tracked, environment-based DB module, and review local DB options (including timezone) before running. The server requires the configured variables at startup.

The previously exposed session secret must be replaced wherever it was used. The current `.env` file is no longer tracked; historical commits have not been rewritten. Local database, login and session behavior must be tested with the new configuration.
