# 프론트엔드 아키텍처 문서

## 목차

1. [기술 스택](#1-기술-스택)
2. [디렉토리 구조](#2-디렉토리-구조)
3. [레이어별 역할과 책임](#3-레이어별-역할과-책임)
4. [인증 및 앱 흐름](#4-인증-및-앱-흐름)
5. [API 레이어](#5-api-레이어)
6. [상태 관리](#6-상태-관리)
7. [UI 및 디자인 시스템](#7-ui-및-디자인-시스템)
8. [다국어 (i18n)](#8-다국어-i18n)
9. [신규 화면 개발 순서](#9-신규-화면-개발-순서)

---

## 1. 기술 스택

| 분류            | 기술                    | 비고                                 |
| --------------- | ----------------------- | ------------------------------------ |
| 프레임워크      | Vue 3 (Composition API) | `<script setup lang="ts">` 기본      |
| 빌드            | Vite 6                  |                                      |
| 언어            | TypeScript 5            | `any`, `as` 사용 지양                |
| 상태 관리       | Pinia                   |                                      |
| 라우팅          | Vue Router 4            |                                      |
| HTTP            | Axios                   | 공통 인스턴스 래핑                   |
| UI 라이브러리   | Element Plus            | 앱 표준 컴포넌트로 감싸서 사용       |
| 스타일          | SCSS                    | 토큰 + element 오버라이드 + 유틸리티 |
| 아이콘          | Google Material Symbols |                                      |
| 패키지 매니저   | pnpm                    |                                      |
| API 타입 생성   | openapi-typescript      | `src/apis/generated/schema.ts`       |
| 컴포넌트 문서화 | Storybook               | `src/stories/`                       |
| CI/CD           | GitLab CI + Pages       | `.gitlab-ci.yml`, Storybook 고정 URL |

---

## 2. 디렉토리 구조

```
iphm-fe/
├── src/
│   ├── main.ts                  # 앱 진입점 (Pinia → ElementPlus → initAuth → Router 순 마운트)
│   ├── App.vue                  # 루트 컴포넌트 (RouterView만 존재)
│   │
│   ├── apis/                    # API 레이어 (백엔드 도메인 기준 분류)
│   │   ├── axios.ts             # 공통 Axios 인스턴스 + 인터셉터
│   │   ├── auth/                # 인증 관련 API
│   │   ├── menus/               # 메뉴 트리 API
│   │   ├── mapNodes/            # 지도 노드 트리 API
│   │   ├── system/              # 공통코드·시스템 설정·다국어 메시지 API
│   │   ├── files/               # 파일 업로드·다운로드 API
│   │   ├── manuals/             # 매뉴얼 API
│   │   ├── generated/           # openapi-typescript 자동 생성 타입 (직접 수정 금지)
│   │   └── schema/              # OpenAPI 소스 스펙 (api-docs.json)
│   │
│   ├── features/                # 화면·도메인 단위 기능 모음
│   │   ├── auth/                # 인증 (LoginPage, components/, composables/)
│   │   ├── dashboard/           # 대시보드
│   │   ├── station/             # 스테이션 상세
│   │   ├── manual/              # 매뉴얼
│   │   ├── admin/               # 관리자 (equipment/, common-code/)
│   │   └── common/              # 공통 화면 (NotFoundPage 등)
│   │
│   ├── layouts/                 # 전역 레이아웃 셸
│   │   ├── MainLayout.vue       # 인증 후 전체 레이아웃 (헤더 + SNB + 콘텐츠 영역)
│   │   ├── MainHeader.vue       # 상단 헤더
│   │   ├── MainSidebar.vue      # 사이드 네비게이션 바
│   │   ├── MainPageTabs.vue     # 열린 페이지 탭 바
│   │   ├── MainContainer.vue    # 메인 스크롤 콘텐츠 영역
│   │   ├── composables/         # 레이아웃 전용 composable
│   │   ├── header/              # 헤더 서브 컴포넌트 모음
│   │   └── sidebar/             # 사이드바 서브 컴포넌트 모음
│   │
│   ├── components/
│   │   ├── app/                 # 앱 표준 Base UI (Element Plus 래핑, App* 접두사)
│   │   ├── common/              # 전역 재사용 복합 UI (PageHeader, Panel, FilterBar 등)
│   │   └── data-table/          # 데이터 테이블 컴포넌트 세트 (AppDataTable, DataTable 등)
│   │
│   ├── composables/             # 전역 공유 composable (useSearchFilter, useTableData)
│   ├── constants/               # 전역 상수 (equipmentStatus 등)
│   ├── i18n/                    # 다국어 (vue-i18n 인스턴스, useLocalize, fallback 메시지)
│   ├── stores/                  # 전역 공유 상태 — Pinia (auth.ts)
│   ├── router/                  # 라우터 인스턴스, 라우트 정의, RouteMeta 타입
│   ├── styles/                  # 디자인 토큰, Element Plus 오버라이드, 유틸리티 클래스
│   ├── types/                   # 전역 공유 타입 선언
│   ├── utils/                   # 순수 유틸리티 함수 (api/callApi, menu, toast)
│   ├── stories/                 # Storybook 스토리 (app/, common/)
│   └── assets/                  # 정적 자원 (이미지 등)
│
├── vite.config.ts
├── tsconfig.json
├── package.json
└── .gitlab-ci.yml
```

---

## 3. 레이어별 역할과 책임

### `src/features/` — 화면 중심 도메인 레이어

- **역할**: 특정 도메인의 화면, 화면 전용 UI 컴포넌트, 화면 로직(composable), 화면 전용 타입을 담는다.
- **라우트 연결**: `<FeatureName>Page.vue`를 feature 루트에 두고 라우트에서 직접 연결한다.
- **API 호출**: API는 `src/apis`에서 호출한다.
- **내부 구조**: feature 규모에 따라 3가지 패턴 중 선택한다.
  - **작은 feature** (컴포넌트 2-3개): feature 루트에 평탄하게 배치
  - **중간 feature** (단일 도메인, 컴포넌트 4개 이상): `components/` 폴더로 묶음
  - **큰 feature** (여러 도메인 영역): 도메인 영역 폴더(`info/`, `board/`, `kpi/`, `overview/`)로 분리, 영역 안은 Section + Panel 평탄
- **Section/Panel 네이밍**: 큰 feature의 도메인 영역 안에서 Section(`*Section.vue`)은 오케스트레이터, Panel(`*Panel.vue`)은 개별 단위. 접미사로 역할을 구분한다.
- **관리자 도메인**: `admin/` 하위에 서브 도메인 폴더를 두어 관리한다 (예: `admin/equipment/`, `admin/common-code/`)

```
features/
├── auth/                          # 작은 feature: 평탄
│   ├── LoginPage.vue
│   └── LoginForm.vue
├── alarm/                         # 중간 feature: 단일 도메인 + components/
│   ├── AlarmPage.vue
│   └── components/
│       ├── AlarmCard.vue
│       └── AlarmFilter.vue
└── station/                       # 큰 feature: 도메인 영역 분리
    ├── StationDetailPage.vue
    ├── info/
    │   ├── StationInfoSection.vue    # 오케스트레이터
    │   └── StationImagePanel.vue     # 개별 단위
    └── board/
        ├── StationBoardSection.vue
        └── StationExplorationBoardSection.vue
```

---

### `src/apis/` — API 레이어

- **역할**: 백엔드 도메인 기준으로 API 호출 함수를 모아둔다. 화면 로직은 포함하지 않는다.
- **분류 기준**: Swagger/OpenAPI 태그 기준 서버 도메인별로 폴더를 나눈다.
- **타입**: `src/apis/generated/schema.ts`의 OpenAPI 생성 타입을 활용한다.
- **공통 인스턴스**: `src/apis/axios.ts` — baseURL, 타임아웃, withCredentials, 인터셉터 등

#### 대시보드 그룹 기준 (`SHOP` / `MAINLINE`)

- 대시보드의 그룹형 API는 적용 공장의 상위 메뉴 구조에 따라 `nodeType: 'SHOP' | 'MAINLINE'` 기준으로 그룹 노드 목록을 조회한다.
- 중요한 기준은 특정 공장명(예: 울산, 알파라인)이 아니라 **해당 적용 공장이 샵 기준인지 메인라인 기준인지**이다.
- 샵 기준 공장은 `nodeType='SHOP'`으로 조회하며, 응답 목록은 샵 목록으로 해석한다.
- 메인라인 기준 공장은 `nodeType='MAINLINE'`으로 조회하며, 응답 목록은 메인라인 목록으로 해석한다.
- 이 그룹 기준은 상위 메뉴 단위와 연결된다. 대시보드 상단 탭, 샵/메인라인 상태 보드, 그룹 노드 필터가 같은 기준을 공유해야 한다.
- 프론트에서는 `VITE_GROUP_NODE_TYPE`으로 기준을 주입하고, 기본값은 `SHOP`이다. 관련 API 래퍼는 `src/apis/dashboard/dashboardApi.ts`의 `NODE_TYPE`을 통해 `nodeType`을 공통 적용한다.
- 이 계층을 다루는 변수명은 특정 기준에 묶인 `shopList`, `mainLineList`보다 `groupNodeItems`처럼 중립적인 이름을 우선 사용한다.

```
apis/
├── axios.ts            # 공통 인스턴스 (모든 API 함수에서 이걸 import)
├── auth/authApi.ts     # login, logout, getMe
├── menus/menuApi.ts    # getMenuTree
├── mapNodes/           # getMapNodeTree
├── system/             # 공통코드(codesApi), 시스템 설정(systemApi), 다국어 메시지
├── files/              # 파일 업로드·다운로드
├── manuals/            # 매뉴얼
├── schema/             # OpenAPI 소스 스펙 (api-docs.json)
└── generated/          # openapi-typescript 자동 생성 타입
    ├── schema.ts        # (직접 수정 금지)
    └── index.ts
```

---

### `src/layouts/` — 전역 레이아웃 셸

- **역할**: 인증 후 전체 화면의 공통 구조(헤더, SNB, 콘텐츠 영역)를 담당한다.
- **구조**: `MainLayout.vue`가 헤더 + SNB(`MainSidebar`) + 페이지 탭(`MainPageTabs`) + 공통 페이지 헤더(`PageHeader`) + 메인 콘텐츠 영역(`MainContainer` 내부 `RouterView`)을 조합한다.
- **공통 페이지 헤더**: `PageHeader`는 `MainPageTabs` 바로 아래에 고정된다. 기본적으로 브레드크럼을 표시하고, 현재 라우트 화면이 `PageHeaderContent` slot을 등록한 경우에만 브레드크럼 아래 콘텐츠와 접기/펼치기 토글을 표시한다.
- **서브폴더**: `header/`, `sidebar/` 서브폴더로 각 영역의 하위 컴포넌트를 분리 관리한다.
- **화면 전용 로직 없음**: 레이아웃은 UI 셸 역할만 하며, 도메인 비즈니스 로직은 두지 않는다.

---

### `src/components/app/` — 앱 표준 Base UI

- **역할**: Element Plus를 감싸서 앱의 디자인 시스템을 점진적으로 반영하는 Base UI 컴포넌트 레이어
- **현재 상태**: 디자이너 작업 중. 디자인 시스템 확정 전이라도 토큰 연결이 쉬운 구조로 유지
- **네이밍**: `App` 접두사 사용 (예: `AppButton`, `AppInput`). `Typography`, `Icon`은 예외적으로 접두사 없이 이 폴더에 위치한다.
- **원칙**:
  - 화면에서 Element Plus를 직접 사용하지 않고, `App*` 컴포넌트를 통해 사용한다.
  - 얇은 wrapper로 시작하고, 실제 반복 요구가 확인된 뒤 props와 slot을 확장한다.
  - Element Plus props 이름을 그대로 노출하지 않고, 앱 기준 인터페이스를 정의한다.
- **Storybook**: `App*` 컴포넌트마다 `src/stories/app/` 에 스토리를 작성한다.

| 컴포넌트                | 감싸는 대상        | 역할                             |
| ----------------------- | ------------------ | -------------------------------- |
| `AppButton`             | `el-button`        | 버튼 (variant, size, loading)    |
| `AppInput`              | `el-input`         | 텍스트 입력                      |
| `AppSelect`             | `el-select`        | 셀렉트 박스                      |
| `AppDropdown`           | `el-dropdown`      | 드롭다운 메뉴                    |
| `AppDropdownItem`       | `el-dropdown-item` | 드롭다운 메뉴 아이템             |
| `AppCheckbox`           | `el-checkbox`      | 체크박스                         |
| `AppSwitch`             | `el-switch`        | 토글 스위치                      |
| `AppTabs`               | `el-tabs`          | 탭 전환                          |
| `AppTree`               | `el-tree`          | 트리 목록                        |
| `AppDatePicker`         | `el-date-picker`   | 날짜 선택                        |
| `AppDateRangePicker`    | `el-date-picker`   | 날짜 범위 선택                   |
| `AppModal`              | `el-dialog`        | 모달 다이얼로그                  |
| `AppPopover`            | `el-popover`       | 팝오버                           |
| `AppPagination`         | `el-pagination`    | 페이지네이션                     |
| `AppSkeleton`           | `el-skeleton`      | 비동기 로딩 스켈레톤             |
| `AppBadge`              | `el-badge`         | 뱃지                             |
| `AppChip`               | —                  | 상태·태그 칩                     |
| `AppBreadcrumb`         | `el-breadcrumb`    | 브레드크럼 네비게이션            |
| `AppDivider`            | `el-divider`       | 구분선                           |
| `AppCollapseTransition` | —                  | 펼침/접힘 트랜지션               |
| `Typography`            | —                  | 모든 텍스트 표현의 기본 컴포넌트 |
| `Icon`                  | —                  | Material Symbols 아이콘 래퍼     |

---

### `src/components/common/` — 전역 재사용 UI

- **역할**: 특정 도메인에 속하지 않고 앱 전반에서 재사용되는 복합 UI 컴포넌트
- `Typography`, `Icon`은 `components/app/`에 위치한다.

| 컴포넌트            | 역할                                                          |
| ------------------- | ------------------------------------------------------------- |
| `PageHeader`        | 페이지 공통 헤더 (브레드크럼 + 본문 슬롯)                     |
| `PageHeaderContent` | 페이지가 공통 `PageHeader` 콘텐츠 영역에 렌더링할 slot을 등록 |
| `Panel`             | 콘텐츠 카드 패널                                              |
| `PanelGroup`        | 여러 Panel을 묶어주는 그룹 래퍼                               |
| `SectionPanel`      | 섹션 구분 패널 (제목 + 콘텐츠 슬롯)                           |
| `FilterBar`         | 검색·필터 입력 영역                                           |
| `FilterChips`       | 활성 필터 칩 목록 표시                                        |
| `FilterChipItem`    | 개별 필터 칩 아이템                                           |
| `Chart`             | 차트 래퍼 (echarts 등)                                        |
| `UploadModal`       | 파일 업로드 모달                                              |
| `ToastContainer`    | 토스트 알림 컨테이너                                          |
| `ToastItem`         | 토스트 알림 아이템                                            |

---

#### PageHeader 콘텐츠 사용 패턴

브레드크럼 아래에 표시할 콘텐츠 UI는 화면/feature가 소유하지만, 실제 표시 위치는 `MainLayout`의 공통 `PageHeader`다. 현재는 검색 필터가 대표 사용 사례이며, 검색 조건이 있는 화면은 페이지 템플릿 상단에 `PageHeaderContent`를 선언한다.

```vue
<template>
  <PageHeaderContent>
    <CommonCodeFilter :filters="filters" @update-filter="updateFilter" @search="handleSearch" />
  </PageHeaderContent>

  <ContentSurface class="common-code-page"> ... </ContentSurface>
</template>
```

`PageHeaderContent`는 자신의 default slot을 `MainLayout`에 등록하고, `MainLayout`은 등록된 slot을 `PageHeader` 내부에서 렌더링한다.

```vue
<PageHeader v-model:expanded="isPageHeaderContentVisible" :has-content="hasPageHeaderContent">
  <PageHeaderContentSlot v-if="pageHeaderContentSlot" />
</PageHeader>
```

필터 컴포넌트는 `FilterBar`와 `AppInput`을 사용하며, 입력 변경은 필드 단위 이벤트로 부모 페이지에 전달한다.

```vue
<template>
  <FilterBar @search="emit('search')">
    <AppInput
      :model-value="filters.code"
      label="공통코드"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'code', $event)"
    />
  </FilterBar>
</template>
```

부모 페이지는 입력 중인 값(`filters`)과 조회에 적용된 값(`appliedFilters`)을 분리한다.

```ts
function updateFilter(key: keyof CommonCodeFilters, value: string): void {
  filters[key] = value
}

function handleSearch(): void {
  appliedFilters.code = filters.code
  appliedFilters.codeName = filters.codeName
}
```

브레드크럼 아래 콘텐츠가 없는 화면은 `PageHeaderContent`를 사용하지 않는다.

---

### `src/components/data-table/` — 데이터 테이블

- **역할**: 목록·표 형태 화면에서 공통으로 사용하는 테이블 컴포넌트 세트
- **`AppDataTable.vue`**: 정렬, 페이지네이션, 폼 인라인 편집을 지원하는 앱 표준 데이터 테이블
- **`DataTable.vue`**: 기본 테이블 구현체 (AppDataTable 내부에서 사용)
- **`DataTableFooter.vue`**: 페이지네이션 및 하단 정보 영역
- **`types.ts`**: 컬럼 정의, 정렬, 페이지네이션 등 테이블 공통 타입

---

### `src/composables/` — 전역 공유 Composable

- **역할**: 여러 feature에서 공통으로 사용하는 상태 로직을 추상화한다. feature 전용 composable은 해당 feature 폴더 안에 둔다.
- **`useSearchFilter.ts`**: 검색어·필터 상태 관리 및 쿼리 파라미터 동기화
- **`useTableData.ts`**: 테이블 데이터 로딩, 페이지네이션, 정렬 상태 공통 처리

---

### `src/constants/` — 전역 상수

- **역할**: 여러 도메인에서 참조하는 상수 정의를 모은다.
- **`equipmentStatus.ts`**: 설비·스테이션 상태 정의 (`EquipmentStatus` 타입 및 관련 상수). 별도 status/variant union을 만들지 말고 이 상수를 사용한다.

---

### `src/stores/` — 전역 상태 (Pinia)

- **역할**: 여러 feature에서 공유가 필요한 상태만 둔다.
- **현재**: `auth.ts` — 로그인한 유저 정보, 인증 상태, 세션 복원(`initAuth`)

---

### `src/styles/` — 디자인 시스템

- **역할**: 디자인 토큰, Element Plus 오버라이드, 유틸리티 클래스
- **상세는 [디자인 시스템 섹션](#7-ui-및-디자인-시스템) 참고**.

---

## 4. 인증 및 앱 흐름

### 앱 시작 순서

```
main.ts
  1. createApp(App)
  2. app.use(pinia)             — Pinia 전역 등록
  3. app.use(ElementPlus)       — Element Plus 전역 등록
  4. await authStore.initAuth() — GET /auth/me → 세션 복원
                                   (실패 시 clearAuth, 오류 무시)
  5. app.use(router)            — 라우터 등록
                                   (initAuth 완료 후 등록해야 가드가 정확한 인증 상태를 봄)
  6. app.mount('#app')
```

### 인증 흐름

```
앱 시작
  └── initAuth() → GET /auth/me
        ├── 성공 → setUser(user) → isAuthenticated = true
        └── 실패 → clearAuth() → isAuthenticated = false

로그인 (useLogin.ts)
  └── POST /auth/login
        ├── 성공 → setUser(user) → router.push('/home')
        └── 실패 → clearAuth() → errorMessage 표시

세션 만료 (axios.ts 인터셉터)
  └── 응답 401 → clearAuth() → router.push({ name: 'login' })
```

### 인증 상태 (`stores/auth.ts`)

| 상태/액션         | 설명                                  |
| ----------------- | ------------------------------------- |
| `user`            | 로그인한 유저 객체 (null = 미인증)    |
| `isAuthenticated` | `user !== null` computed              |
| `userName`        | `user.name` computed                  |
| `setUser(user)`   | 로그인 성공 후 유저 저장              |
| `clearAuth()`     | 로그아웃/만료 시 상태 초기화          |
| `initAuth()`      | 앱 시작 시 세션 복원 (`GET /auth/me`) |

---

## 5. API 레이어

### 공통 Axios 인스턴스 (`apis/axios.ts`)

```
baseURL  : VITE_API_BASE_URL 환경 변수
timeout  : 10,000ms
withCredentials: true (쿠키 세션 방식)
Content-Type: application/json
인터셉터 : 응답 401 → clearAuth + 로그인 페이지 이동
```

### API 함수 작성 기준

- `axiosInstance`를 import하여 사용
- 반환 타입에 `src/apis/generated/schema.ts`의 OpenAPI 타입 활용

### 공통 API 호출 Composable (추가 예정)

향후 화면이 늘어나면서 반복되는 패턴(로딩 상태, 에러 토스트, 성공 후 캐시 무효화 등)을 공통 composable로 추상화할 예정입니다.

예상 형태:

```ts
// 예: useApiMutation — 성공/실패 토스트, 쿼리 무효화를 공통 처리
const { mutate, isLoading } = useApiMutation({
  mutationFn: (payload) => createAlarm(payload),
  toasts: { success: '알람이 등록되었습니다.' },
  invalidateKeys: [['alarms']],
})

// 예: useApiQuery — 로딩/에러 상태를 공통 처리
const { data, isLoading } = useApiQuery({
  queryKey: ['alarms'],
  queryFn: getAlarmList,
})
```

### OpenAPI 타입 재생성

백엔드 API 스펙이 바뀌면:

```bash
# api-docs.json을 최신 버전으로 교체 후
pnpm gen:api-types
```

`src/apis/generated/schema.ts`는 자동 생성 파일이므로 직접 수정하지 않는다.

### 새 API 도메인 추가

```
apis/
└── <domain>/
    └── <domain>Api.ts   # 예: notificationApi.ts
```

---

## 6. 상태 관리

- **Pinia store**는 여러 feature에서 공유가 필요한 상태만 `src/stores/`에 생성한다.
- 특정 feature 전용 상태는 해당 feature의 composable에서 `ref`, `reactive`로 관리한다.
- store 파일명은 도메인 이름 단수형 소문자 (`auth.ts`, `users.ts`)
- store 함수명은 `use<Name>Store` (예: `useAuthStore`).

---

## 7. UI 및 디자인 시스템

### App 컴포넌트 사용

Element Plus를 기반으로 하며 **디자인 시스템을 적용한 공통 Base UI 컴포넌트를 `src/components/app/`에서 관리한다.**

**`App*` 래퍼가 존재하는 컴포넌트는 화면에서 Element Plus를 직접 사용하지 않고 반드시 `App*`를 통해 사용한다.**  
아직 래퍼가 없는 Element Plus 컴포넌트는 직접 사용 가능하지만, 반복 사용이 시작되면 `src/components/app`에 래퍼를 추가하는 것을 우선 검토한다.

컴포넌트 목록 및 역할은 [레이어별 역할과 책임 — src/components/app/](#srccomponentsapp--앱-표준-base-ui) 참고.

```html
<!-- ❌ App* 래퍼가 있는데 Element Plus 직접 사용 -->
<el-button type="primary">저장</el-button>

<!-- ✅ App 컴포넌트 사용 -->
<AppButton variant="primary">저장</AppButton>
```

### Storybook 운영

- Storybook은 컴포넌트 문서화와 UI 확인 용도로 사용한다.
- 고정 Storybook 주소는 `GitLab Pages`로 배포한다.
- `develop` 브랜치에 push되면 `build-storybook` 결과가 GitLab Pages로 배포된다.

### Typography 사용

화면에 텍스트를 출력할 때는 HTML 태그나 클래스 직접 지정 대신 `<Typography>`를 사용한다.

```html
<Typography variant="heading-md">제목</Typography>
<Typography variant="body-sm" as="p">본문 내용</Typography>
<Typography variant="label-xs">라벨</Typography>
```

### Icon 사용

Material Symbols 아이콘을 사용한다.

```html
<Icon name="notifications" /> <Icon name="settings" size="24" />
```

### 스타일 구조

```
styles/
├── main.scss            # 전역 엔트리 (모든 레이어를 @use)
├── tokens/
│   ├── _colors.scss     # 색상 디자인 토큰
│   ├── _typography.scss # 타이포그래피 토큰
│   ├── _shadows.scss    # 그림자 토큰
│   └── _index.scss      # 토큰 배럴 export
├── element/
│   └── _index.scss      # Element Plus CSS 변수를 토큰으로 오버라이드
└── utilities/
    ├── _layout.scss     # flex, align, justify 유틸리티 클래스
    ├── _spacing.scss    # gap, spacing 유틸리티 (u-gap-12 = 12px)
    └── _index.scss      # 유틸리티 배럴 export
```

### 유틸리티 클래스

간단한 레이아웃 조합에만 제한적으로 사용한다.

```html
<div class="u-flex u-align-center u-gap-12">...</div>
```

허용 범위: `flex`, `align`, `justify`, `gap`, `spacing`, `w-full`, `h-full`, `min-w-0`, text ellipsis.

---

## 8. 다국어 (i18n)

### 구조

`src/i18n/` 에서 다국어 처리를 담당한다.

```
i18n/
├── index.ts             # vue-i18n 인스턴스 생성 + 언어 초기화
├── useLocalize.ts       # 화면에서 사용하는 다국어 composable
└── fallbackMessages.ts  # 서버에서 메시지를 로드하기 전 사용하는 폴백 텍스트
```

### 다국어 메시지 관리

- 메시지는 백엔드 API (`src/apis/system/systemApi.ts`의 `getSystemLanguageMessages`)에서 동적으로 로드한다.
- 서버 응답 전 `fallbackMessages.ts`의 폴백 텍스트를 사용한다.
- 사용자의 언어 선택은 `localStorage`에 저장되어 다음 접속 시 복원된다.

### 사용 방법

```ts
// composable 방식
const { t } = useLocalize()

// 템플릿
<span>{{ t('key.path') }}</span>
```

---

## 9. 신규 화면 개발 순서

새로운 도메인 화면을 추가할 때의 전체 작업 순서  
(아래 예시는 `alarm` 도메인 화면을 기준으로 설명합니다)

### Step 1. Feature 폴더 생성

`src/features/<domain>/` 아래에 페이지 Vue 파일을 바로 둔다. 별도 `pages/` 폴더는 만들지 않는다.
컴포넌트가 많고 단일 도메인이라면 `components/` 폴더로 묶고, 여러 도메인 영역으로 화면이 나뉘면 영역 폴더(`info/`, `board/` 등)로 분리한다.

```
src/features/alarm/
├── AlarmPage.vue              # 라우트 연결 진입점 (feature 루트)
├── components/                # 단일 도메인 + 컴포넌트 다수: components/ 폴더 사용
│   ├── AlarmCard.vue
│   └── AlarmFilter.vue
├── composables/               # composable 여러 개 생기면 폴더로
│   └── useAlarmList.ts
└── types.ts                   # 단일 파일이면 폴더 없이
```

---

### Step 2. API 함수 추가

백엔드 도메인 기준으로 `src/apis/<domain>/` 아래에 만든다.

```ts
// src/apis/alarm/alarmApi.ts
import { axiosInstance } from '@/apis/axios'
import type { components } from '@/apis/generated'

export type AlarmListResponse = components['schemas']['ApiResponseListAlarmResponse']
export type AlarmItem = components['schemas']['AlarmResponse']

export async function getAlarmList(): Promise<AlarmItem[]> {
  const { data } = await axiosInstance.get<AlarmListResponse>('/alarms')
  return data.data ?? []
}
```

---

### Step 3. 라우트 등록

`src/router/routes.ts`에 라우트를 등록한다.

```ts
{
  path: '/home',
  component: () => import('@/layouts/MainLayout.vue'),
  meta: { requiresAuth: true },
  children: [
    // 기존 라우트 ...
    {
      path: 'alarm',
      name: 'alarm',
      component: () => import('@/features/alarm/AlarmPage.vue'),
      meta: { requiresAuth: true },
    },
  ],
}
```

---

### 완성된 파일 구조 예시

```
src/
├── apis/
│   └── alarm/
│       └── alarmApi.ts              ← Step 2
├── features/
│   └── alarm/
│       ├── AlarmPage.vue            ← Step 4 (feature 루트)
│       ├── components/              ← 단일 도메인 + 컴포넌트 다수
│       │   └── AlarmCard.vue
│       └── composables/
│           └── useAlarmList.ts      ← Step 3
└── router/
    └── routes.ts                    ← Step 5
```
