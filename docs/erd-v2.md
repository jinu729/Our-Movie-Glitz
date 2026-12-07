# OMG 2.0 핵심 ERD
원본 sql/0813.sql과 auth-v2, booking-v2, booking-v3 SQL에 근거. 전체 DB가 아니라 예매·인증 핵심 관계만 표시. 기존 관계선은 논리 관계이며 실제 FK 강제 여부는 아래 구분한다.
```mermaid
erDiagram
 USER ||--o{ TICKET : "logical owner"
 MOVIE ||--o{ SCREEN : "logical movie"
 CINEMA ||--o{ SCREEN : "logical cinema"
 SCREEN ||--o{ SEAT : "logical screening"
 MOVIE ||--o{ TICKET : "logical movie"
 CINEMA ||--o{ TICKET : "logical cinema"
 TICKET ||--o{ BOOKING_SEAT : "FK allocation"
 SEAT ||--o| BOOKING_SEAT : "FK unique seat"
 SCREEN ||--o{ BOOKING_SEAT : "FK screening"
 TICKET ||--o| MOCK_PAYMENT : "FK unique payment"
 USER {
 int user_no PK
 varchar user_id UK
 varchar user_pwd
 boolean user_auth
 boolean user_del
 }
 MOVIE {
 int movie_no PK
 int movie_price
 varchar movie_title
 }
 CINEMA {
 int cinema_no PK
 varchar cinema_name
 }
 SCREEN {
 int screen_no PK
 int sc_movie_no
 int sc_cinema_no
 date screen_date
 time screen_starttime
 }
 SEAT {
 int seat_no PK
 int seat_screen_no
 int seat_cinema_no
 varchar seat_name
 boolean seat_reserve
 }
 TICKET {
 int ticket_no PK
 int ticket_user_no
 int ticket_movie_no
 int ti_se_cinema_no
 int ticket_total_price
 varchar ticket_seat
 datetime ticket_date
 time ticket_time
 int ticket_cnt
 int payment
 enum booking_status
 datetime expires_at
 }
 BOOKING_SEAT {
 int seat_no PK,FK
 int ticket_no FK
 int screen_no FK
 }
 MOCK_PAYMENT {
 int ticket_no PK,FK
 int amount
 datetime paid_at
 }
```
## 실제 마이그레이션 제약
| SQL | 변경 |
|---|---|
| auth-v2 | user_id unique, user_pwd varchar(255) |
| booking-v2 | screen(sc_movie_no,sc_cinema_no,screen_date,screen_starttime) unique; seat(seat_screen_no,seat_name) unique; booking_seat PK/FK 3개 |
| booking-v3 | ticket.booking_status / expires_at / expiry index; mock_payment ticket_no PK/FK |
ticket_seat CSV는 호환성 때문에 유지하며 현재 좌석 배정은 booking_seat로 관리. 취소/만료 시 배정 행 삭제, 티켓 기록 유지. 기존 티켓은 LEGACY로 남는다. 과거 예약 정합성 및 레거시 삭제 트리거/이벤트 검토 없이는 운영 적용 금지. 원본 SQL의 논리 관계에 FK가 모두 존재한다고 가정하지 않는다.
[원본 스키마](../sql/0813.sql) · [auth-v2](../sql/auth-v2.sql) · [booking-v2](../sql/booking-v2.sql) · [booking-v3](../sql/booking-v3.sql)
