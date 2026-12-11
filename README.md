# PHM System — Frontend (Demo)

제조 설비의 **PHM(Prognostics & Health Management, 예지보전)** 을 위한 웹 프론트엔드입니다.
설비·센서 마스터 관리, 플랜트 맵, 진단/알람, 수집 디바이스·스케줄, 다국어·권한(RBAC),
대시보드/통계 등 운영 화면을 제공합니다.

> **포트폴리오용 공개 데모입니다.** 실제 고객사·법인명·SSO 코드·서버 주소(IP/터널)·배포 설정은
> 제거하거나 더미 값으로 대체했습니다. 동작에는 본인의 백엔드 API가 필요합니다(`.env`).

## Tech Stack

- **Vue 3** (`<script setup>`) · **Vite** · **TypeScript** (`vue-tsc` 타입체크)
- **Pinia** (상태) · **Vue Router** · **Vue I18n**
- **Element Plus** · **@tanstack/vue-table** · **ECharts / echarts-gl** (차트·3D)
- **axios** · **dayjs** · **interact.js**(드래그) · **vue3-pdf-app**(매뉴얼 뷰어)
- 백엔드 OpenAPI 스키마에서 타입 생성 (`openapi-typescript`)
- Storybook (컴포넌트 문서)

## Architecture

Feature 기반 구조로 도메인을 분리했습니다. 자세한 설계는 [`ARCHITECTURE.md`](./ARCHITECTURE.md) 참고.

```
src/
├─ apis/        # 도메인별 API 모듈 + OpenAPI 생성 타입 (generated/)
├─ features/    # 도메인 기능 (auth, admin, dashboard …)
├─ components/  # 공통/앱 컴포넌트, data-table
├─ composables/ # 재사용 로직
├─ layouts/     # 헤더·사이드바 등 레이아웃
├─ i18n/        # 다국어 (서버 메시지 + 캐시)
└─ styles/      # SCSS 토큰/디자인 시스템
```

## Getting Started

```bash
pnpm install
cp .env.example .env     # VITE_API_PROXY_TARGET 등 설정
pnpm dev                 # http://localhost:5173
pnpm build               # vue-tsc 타입체크 + vite build
```

개발 서버는 `/api/v1` 요청을 `VITE_API_PROXY_TARGET`(본인 백엔드)으로 프록시합니다.

## Notes

- `.env` 는 제외했고 `.env.example` 만 포함합니다. 실제 서버 주소/키는 본인 값으로 채우세요.
- 로그인 화면의 법인 목록·SSO 코드는 더미 값(`데모 법인 A/B`)입니다.
- `src/apis/schema/api-docs.json` 의 서버 주소는 `localhost` 로 대체했습니다.
- 배포(Docker/CI/nginx) 설정은 공개 데모에서 제외했습니다.
