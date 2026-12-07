# OMG 2.0 시스템 아키텍처
범위: 개인 브랜치의 구현된 인증·예매·모의 결제 및 6개 UI. 다른 레거시 라우트는 별도 검토 대상.
```mermaid
flowchart LR
 U[브라우저] --> V[Vue 3 / Router / Vuex]
 V -->|Axios + Cookie| E[Express :3000]
 E --> S[Session / Origin guard]
 S --> A[Auth router]
 S --> B[Booking router]
 S --> L[Legacy routes / selected guards]
 A --> P[mysql2 pool]
 B --> T[Transaction / Lifecycle]
 X[30초 expiry sweep] --> T
 T --> P
 P --> D[(MySQL)]
 CI[GitHub Actions] --> Q[Node test + MySQL fixture]
 CI --> W[Chromium + Mock API]
```
## 설계 설명
- 브라우저 Vuex는 표시/예매 선택 전달용이며 서버 인증 근거가 아니다. express-session 쿠키 omg.sid, 로그인 시 세션 재생성, DB에서 활성 사용자/권한 재조회. 기본 MemoryStore와 프로세스 단위 rate limit이므로 운영 확장성은 별도 작업.
- 예매 요청은 영화/상영관/날짜/시간/1~8개 좌석 ID만 신뢰 범위에서 검증. 세션 사용자와 DB 가격을 사용하고 상영 회차/좌석 잠금, booking_seat 유일성 및 트랜잭션으로 중복 방지.
- 예약 종료 시간은 UTC 기준 현재+10분과 한국시간 상영 시작 중 이른 값. 결제·취소·만료는 티켓 행 잠금 후 처리. 모의 결제는 ticket_no PK로 중복 기록 방지. 스위퍼는 30초 주기로 만료 후보 최대 100개를 조회한다.
```mermaid
sequenceDiagram
 participant V as Vue
 participant B as Booking API
 participant D as MySQL
 V->>B: POST /movie/book
 B->>D: BEGIN / lock screen, movie, seats
 B->>D: insert ticket HOLD / allocation / update seat
 D-->>B: COMMIT
 B-->>V: 201 ticket_no + server total
 V->>B: POST /movie/booking/:id/pay
 B->>D: lock ticket / expiry check
 B->>D: insert mock_payment / mark PAID
 D-->>B: COMMIT
 B-->>V: 200 PAID
```
## 핵심 API 계약
| Method | Path | 역할 |
|---|---|---|
| POST | /auth/id_check, /auth/join, /auth/login | 아이디 검증/가입/로그인 |
| GET | /auth/me | 세션 및 활성 회원 확인 |
| POST | /auth/logout | 세션 종료 |
| GET | /movie/movies | 영화 조회 |
| POST | /movie/cinemas, /movie/availableDates, /movie/availableTimes, /movie/seats | 선택 데이터 조회 |
| POST | /movie/book | 세션 기반 HOLD 생성, 201 |
| GET | /movie/payment/:ticket_no | 본인 티켓 상세/만료 확인 |
| POST | /movie/booking/:ticket_no/pay | 모의 결제, 반복 PAID 요청 200 |
| POST | /movie/booking/:ticket_no/cancel | HOLD 취소 |
400 입력 오류, 401 미인증, 403 권한, 404 미존재/타인 티켓, 409 충돌/불가 상태, 503 차단 레거시 기능. 모든 레거시 API가 동일 계약을 가진다는 뜻은 아니다.
## 증빙
[인증](../omg_back/auth/session.js), [예매](../omg_back/booking/router.js), [상태 전환](../omg_back/booking/lifecycle.js), [앱 진입점](../omg_back/app.js), [최종 QA](qa-phase6-final.md).
