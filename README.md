# OMG 2.0 · Our Movie Glitz
> 영화 탐색부터 좌석 예매, 모의 결제까지 — 기존 팀 프로젝트의 개인 리팩토링

**Portfolio / Demo · Vue 3 · Express · MySQL 8.4 (CI) · Playwright**

[팀 원본](https://github.com/eunmi12/Our-Movie-Glitz) | [개인 개발 브랜치](https://github.com/jinu729/Our-Movie-Glitz/tree/refactor/auth-v2) | [최종 QA](docs/qa-phase6-final.md) | [실제 화면 18장](https://github.com/jinu729/Our-Movie-Glitz/actions/runs/47822605880/artifacts/16061950605)

## 프로젝트 소개
원본: 2024.07.17–2024.08.20, 7인 교육 팀 프로젝트. 개인 담당: 헤더/푸터, 일반 로그인·회원가입, 카카오 로그인, 아이디/비밀번호 찾기, 영화 목록·상세, 단계별 예매, Vuex 상태 관리. [당시 개인 기여 커밋](https://github.com/eunmi12/Our-Movie-Glitz/commit/26270590e2581d587bf70dbfbc059cff7ebfeaa8).

2.0: 2026년 12월 개인 브랜치에서 ChatGPT와 함께 코드 분석, 인증·예매·결제 리팩토링, 반응형 UI, CI 기반 QA 및 문서화를 진행. 기존 팀 전체 기능의 최초 개발을 개인 성과로 주장하지 않습니다.

## 검증된 개선 성과
| 항목 | 결과 |
|---|---|
| 동시 좌석 예매 8건 | 성공 1건 / 충돌 7건 |
| 동일 티켓 동시 모의 결제 6건 | 결제 레코드 1건 |
| 예약 만료 | 최대 10분, 만료·취소 시 해당 좌석 반환 |
| 브라우저 | Chromium 3개 뷰포트 시나리오 통과, 6화면 × 3 크기 |
| npm audit 집계 | 111 → 43 (61.3% 감소), 잔여 Critical 4 / High 19 |
| CI | MySQL 인증·예매 테스트 2개, Playwright 3개 통과; 빌드 경고 3건 |

근거: [검증된 의존성 커밋](https://github.com/jinu729/Our-Movie-Glitz/commit/be16dfb8fb58b6d2bf69d2d9a0a9cd377aa53d70), [최종 기능·의존성 검증 실행](https://github.com/jinu729/Our-Movie-Glitz/actions/runs/47824165276). 브라우저는 모의 API, MySQL은 격리 테스트 스키마 사용. 운영 서비스의 안전성이나 실제 결제 성공을 의미하지 않습니다.

## 주요 흐름
```mermaid
flowchart LR
 A[영화 목록/상세] --> B[상영관·날짜·시간]
 B --> C[좌석 선택]
 C --> D[HOLD 임시 예약]
 D --> E[모의 결제 PAID]
 D --> F[만료/취소]
 F --> G[좌석 반환]
```

## 기술 및 코드
| 계층 | 구성 |
|---|---|
| Frontend | Vue 3, Vue Router, Vuex, Axios, Bootstrap, 공통 CSS |
| Backend | Node.js 22 (CI), Express, express-session, bcrypt, mysql2 |
| Database | MySQL, InnoDB 트랜잭션, 유일성 제약 |
| QA | Node test, Playwright Chromium, GitHub Actions, npm audit |

[인증](omg_back/auth/router.js) · [예매](omg_back/booking/router.js) · [예약 상태](omg_back/booking/lifecycle.js) · [디자인 시스템](omg_front/src/assets/cinema.css) · [브라우저 테스트](omg_front/qa/ui.spec.cjs)

## 로컬 실행 (격리된 개발 DB만)
1. Node.js 22 및 MySQL 8.4 환경 준비. 원본 SQL은 여러 작업 파일로 구성되어 있으므로 전체를 무작정 실행하지 말고 스키마/트리거를 검토하여 별도 DB를 준비합니다.
2. 백업·중복·InnoDB·레거시 예약 정합성을 확인한 뒤 auth-v2, booking-v2, booking-v3 순서로 마이그레이션을 검토합니다. 운영 DB에는 자동 적용하지 않습니다.
3. omg_back/.env.example을 omg_back/.env로 복사하여 DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, COOKIE_SECRET을 로컬에서 설정합니다. 세션 비밀값은 32자 이상, 기존 노출값은 교체하며 Git에 기록하지 않습니다. 필요 시 신뢰된 MySQL 공개키 파일 DB_SERVER_PUBLIC_KEY_FILE을 설정합니다.
4. 각각 별도 터미널에서 실행합니다.

```bash
cd omg_back
npm ci --legacy-peer-deps
npm start
```
```bash
cd omg_front
npm ci --legacy-peer-deps
npm run serve
```
Frontend http://localhost:8081 / API http://localhost:3000. 로컬 전체 DB 재현은 별도 검증 대상입니다. 테스트 DB 전용 제약을 지킨 CI 실행을 권장합니다.

## 문서
- [시스템 아키텍처 및 API](docs/architecture-v2.md)
- [핵심 ERD](docs/erd-v2.md)
- [개선 전후 비교](docs/refactor-comparison-v2.md)
- [포트폴리오 및 이력서](docs/portfolio-v2.md)
- [최종 QA](docs/qa-phase6-final.md)
- [병합 전 검토](docs/merge-review-v2.md)

## 범위와 주의사항
실제 PG, 환불, 쿠폰, 안전한 소셜 로그인 및 계정 복구 재개, 기존 평문 계정 이전, 운영 DB 마이그레이션, 전체 접근성 및 전체 경로 보안 인증은 미완료입니다. 기존 계정 복구·소셜 로그인 등 일부 레거시 기능은 안전한 재구현 전 차단됩니다. 기존 master 및 팀 원본은 유지하며, 이 브랜치는 자동 병합·배포하지 않습니다.
