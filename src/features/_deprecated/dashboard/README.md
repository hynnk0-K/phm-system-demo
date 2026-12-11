# Dashboard

홈(`/`)과 그룹 노드 도면(`/group/:nodeId`) 라우트가 공통 `DashboardLayout` 위에 자식 라우트로 얹혀 동작한다. 레이아웃이 상단(Overview + KPI)을 그리고 `<RouterView />` 자리에 라우트별 보드 페이지(`HomeBoardPage` / `GroupBoardPage`)가 들어간다.

## 왜 "group" 인가?

공장별로 대시보드의 그룹 단위가 다르다.

- 울산: **SHOP** 기준
- 알파라인: **MAINLINE** 기준

백엔드 스펙도 그룹 노드(`nodeType: SHOP | MAINLINE`) 단위로 모든 API 가 동작한다. 그래서 코드/라우트/컴포넌트 이름은 특정 공장의 단위(`shop`) 가 아니라 **중립적인 `group`** 로 통일.

- 라우트: `/group/:nodeId(\d+)`
- 폴더: `home/`, `group/`
- 실제 SHOP/MAINLINE 분기는 `.env` 의 `VITE_GROUP_NODE_TYPE` 으로 처리

## 라우트

```
/                       → DashboardLayout > HomeBoardPage
/group/:nodeId(\d+)     → DashboardLayout > GroupBoardPage
```

| Path                  | Name            | 컴포넌트         |
| --------------------- | --------------- | ---------------- |
| `/`                   | `home`          | `HomeBoardPage`  |
| `/group/:nodeId(\d+)` | `group-drawing` | `GroupBoardPage` |

라우트 meta: `mainContainerFit: true` (MainContainer 가 viewport 높이로 고정 → 보드 내부 스크롤 동작).

## 폴더 구조와 규칙

```
src/features/dashboard/
├── DashboardLayout.vue                     ← 공통 레이아웃 (상단 + RouterView)
├── DashboardBoardFrame.vue                 ← 공통 보드 프레임 (Home/Group 둘 다 사용)
├── useDashboardContext.ts                  ← provide/inject 헬퍼
├── README.md
│
├── overview/                               ← Layout 공통 도메인 영역 (페이지 X, flat)
│   ├── DashboardOverviewSection.vue
│   ├── TotalEquipmentStatusStatsPanel.vue
│   ├── PeriodAlarmStatsPanel.vue
│   ├── PeriodAlarmBarChart.vue
│   ├── PeriodAlarmChartHeader.vue
│   ├── PeriodAlarmLineChart.vue
│   ├── PeriodAlarmStatsSummary.vue
│   ├── PeriodAlarmStatsViewSwitch.vue
│   └── types.ts
│
├── kpi/                                    ← Layout 공통 도메인 영역 (페이지 X, flat)
│   ├── DashboardKpiSection.vue
│   ├── DiagnosisListKpiPanel.vue
│   ├── DiagnosisReasonTop5KpiPanel.vue
│   ├── DowntimePreventionAmountKpiPanel.vue
│   └── Pm40ConsistencyKpiPanel.vue
│
├── home/                                   ← / 라우트 페이지 (페이지 O → components/)
│   ├── HomeBoardPage.vue
│   └── components/
│       ├── StatusBoardSection.vue
│       ├── GroupStatusPanel.vue
│       ├── GroupStatusGraphView.vue
│       ├── GroupStatusListView.vue
│       └── StatusSummaryRow.vue
│
└── group/                                  ← /group/:nodeId 라우트 페이지 (페이지 O → components/)
    ├── GroupBoardPage.vue
    └── components/
        ├── DrawingBoardSection.vue
        ├── drawing/                        ← sub-domain 폴더 유지
        │   ├── DrawingPanel.vue
        │   ├── DrawingMap.vue
        │   ├── DrawingMapControls.vue
        │   ├── DrawingWidget.vue
        │   └── types.ts
        └── equipment/                      ← sub-domain 폴더 유지
            ├── EquipmentListPanel.vue
            ├── EquipmentProcessGroupPanel.vue
            ├── EquipmentListFilter.vue
            ├── EquipmentSensorTable.vue
            └── types.ts
```

### 폴더 규칙

1. **페이지 있는 폴더** (`home/`, `group/`) → `Page.vue` root + `components/` 에 나머지
2. **페이지 없는 공통 도메인 영역** (`overview/`, `kpi/`) → flat
3. **그룹화가 의미 있는 sub-domain** (`group/components/drawing/`, `group/components/equipment/`) → 폴더 유지, 안에서는 flat

다른 페이지(`admin/sensor-bulk/`, `auth/` 등)의 `Page + components/` 패턴과 일치한다. `overview`, `kpi` 처럼 페이지 없이 Layout 의 도메인 영역 역할만 하는 경우는 wrap 안 하고 flat.

## 공유 상태 (`useDashboardContext`)

[useDashboardContext.ts](useDashboardContext.ts) — provide/inject 기반.

`DashboardLayout` 이 한 번만 fetch + 보유하고, 두 보드 페이지 어디서든 inject 해서 사용한다.

```ts
interface DashboardContext {
  groupNodeItems: Ref<DashboardOverviewResponse[]> // 전체 그룹 노드 응답
  selectedNodeId: Ref<number | undefined> // 현재 라우트의 nodeId
  isSummaryExpanded: Ref<boolean> // 보드 펼침 토글
}
```

라우트가 `/` ↔ `/group/X` 로 바뀌어도 `DashboardLayout` 은 같은 인스턴스라 `groupNodeItems` 캐시는 유지된다. 자식 보드 페이지만 교체된다.

## 데이터 흐름

### 1) `DashboardLayout` 이 단일 소스

```ts
onMounted: getDashboardOverview()
  └→ groupNodeItems: DashboardOverviewResponse[]
     (PeriodAlarm 탭 UI 와 StatusBoard 그리드가 전체 그룹을 필요로 함)

selectedNodeId = route.params.nodeId 를 Number 로 파싱
  (없으면 undefined = 홈, 있으면 해당 노드 id)
```

`provideDashboardContext` 로 자식에게 노출.

### 2) Overview 패널들 (DashboardLayout 이 직접 prop 전달)

**TotalEquipmentStatusStatsPanel**

- prop: `groupNodeItems`, `selectedNodeId`
- `selectedNodeId === undefined` → 전체 합산
- 그 외 → 해당 nodeId 만 필터해서 합산
- 별도 API 호출 없음 (overview 응답에 status counts 가 들어있음)

**PeriodAlarmStatsPanel**

- prop: `groupNodeItems`, `activeNodeId`
- 탭 UI: `전체 + 각 그룹 노드`
- `activeNodeId` 가 지정되면 watcher 로 해당 탭 자동 선택
- 탭 변경 → `getAlarmDailySummary({ nodeId })` 호출

### 3) 보드 영역 (자식 라우트)

**HomeBoardPage** (`/` 에서)

- `useDashboardContext` 로 `groupNodeItems` / `isSummaryExpanded` 주입
- `StatusBoardSection` 1줄 렌더링
- StatusBoardSection 이 각 응답 아이템마다 `GroupStatusPanel` 렌더링
- 패널 타이틀 클릭 시 `{ name: 'group-drawing', params: { nodeId: item.nodeId } }` 로 이동

**GroupBoardPage** (`/group/:nodeId` 에서)

- `useDashboardContext` 로 `selectedNodeId` / `isSummaryExpanded` 주입
- `DrawingBoardSection` 1줄 렌더링
- DrawingBoardSection 의 도면 타이틀은 `menuStore.getMenuChainByNodeId(nodeId)` 로 i18n 라벨
- `EquipmentListPanel` 에 `nodeId` 전달 → `getEquipmentTree(nodeId)`

## 라우트 ↔ menuCode ↔ nodeId

- 라우트는 `/group/:nodeId(\d+)` 로 숫자만 받음
- 백엔드 메뉴 url 포맷은 신경 쓰지 않음. `MenuTreeResponse.nodeId` 가 있으면 그 메뉴는 group node 매핑으로 간주
- [utils/menu.ts](../../utils/menu.ts) 의 `resolveMenuItemPath` 가 `item.nodeId !== undefined` 면 `/group/{nodeId}` 로 변환
- 그래서 헤더 네비/사이드바/대시보드 카드 타이틀 → 모두 `/group/{nodeId}` 로 모임

`MenuTreeResponse.nodeId` 가 백엔드에서 내려와 nodeId ↔ menuCode 매핑은 menuStore 만으로 완결된다 (`getMenuChainByNodeId`, `getMenuChainByCode`).

## 그룹 노드 기준 (SHOP / MAINLINE) 주입

- `.env` 의 `VITE_GROUP_NODE_TYPE` (`SHOP` | `MAINLINE`) 로 주입
- [dashboardApi.ts](../../apis/dashboard/dashboardApi.ts) 내부에서 `NODE_TYPE` 으로 한 번 읽어 모든 dashboard API 호출의 query 에 자동으로 박힘
- 화면 코드에서는 nodeType 을 신경 쓰지 않음 (`getDashboardOverview()` 처럼 호출)
- 미주입 시 `SHOP` fallback

공장별 빌드 시점에 env 값만 갈아끼우면 됨. 소스 변경 없음.

## API 호출

[`src/apis/dashboard/dashboardApi.ts`](../../apis/dashboard/dashboardApi.ts)

| 함수                                | 엔드포인트                           | 호출 위치                          |
| ----------------------------------- | ------------------------------------ | ---------------------------------- |
| `getDashboardOverview({ nodeId? })` | `GET /dashboard/overview`            | DashboardLayout                    |
| `getAlarmDailySummary({ nodeId? })` | `GET /dashboard/alarm/daily-summary` | PeriodAlarmStatsPanel (탭 변경 시) |
| `getEquipmentTree(id, { status? })` | `GET /dashboard/equipment-tree/{id}` | EquipmentListPanel                 |

모든 호출은 `callApi` 로 감싸 로딩/에러 토스트를 일관 처리한다.

## 진입 시나리오 별 호출 순서

### A. 홈 직접 진입 (`/`)

```
1. DashboardLayout 마운트 → onMounted → getDashboardOverview()  ── 전체 그룹
2. selectedNodeId computed = undefined
3. Overview 패널들 렌더 (전체 합산)
4. HomeBoardPage 마운트 → StatusBoardSection 렌더
```

### B. 카드 타이틀 클릭 → `/group/{nodeId}`

```
1. router.push({ name:'group-drawing', params:{ nodeId } })
2. DashboardLayout 은 그대로 (unmount 안 됨)
3. selectedNodeId computed = 해당 nodeId
4. RouterView 가 HomeBoardPage 를 GroupBoardPage 로 교체
5. GroupBoardPage 마운트 → DrawingBoardSection 렌더
6. EquipmentListPanel.watch(nodeId) → getEquipmentTree(nodeId)
7. Overview 패널들 (DashboardLayout 의 자식) 은 selectedNodeId 변화에 반응
   ├── TotalEquipmentStatusStatsPanel ─ targetItems 필터
   └── PeriodAlarmStatsPanel ─ 탭 자동 선택 + getAlarmDailySummary({ nodeId })
```

### C. `/group/{nodeId}` 직접 진입 / 새로고침

```
1. DashboardLayout 마운트 → onMounted → getDashboardOverview()  ── 전체 그룹
2. selectedNodeId = route 에서 즉시 파싱
3. B 의 4 ~ 7 과 동일
```

### D. 헤더 네비 / 사이드바 메뉴 클릭

```
1. HeaderNav.handleMenuClick(item)
2. resolveMenuItemPath(item)
   └─ item.nodeId=6 → '/group/6'  (url 포맷 무관)
3. router.push('/group/6')  → C 와 동일 흐름
```

## 코드 위치 빠른 참조

| 파일                                                                                 | 역할                                           |
| ------------------------------------------------------------------------------------ | ---------------------------------------------- |
| [DashboardLayout.vue](DashboardLayout.vue)                                           | 공통 레이아웃 (Overview/KPI 상단 + RouterView) |
| [DashboardBoardFrame.vue](DashboardBoardFrame.vue)                                   | 보드 공통 프레임                               |
| [useDashboardContext.ts](useDashboardContext.ts)                                     | provide/inject 헬퍼                            |
| [home/HomeBoardPage.vue](home/HomeBoardPage.vue)                                     | `/` 보드 페이지                                |
| [home/components/StatusBoardSection.vue](home/components/StatusBoardSection.vue)     | 홈에서 그룹 노드별 카드 그리드                 |
| [home/components/GroupStatusPanel.vue](home/components/GroupStatusPanel.vue)         | 그룹 노드 카드                                 |
| [group/GroupBoardPage.vue](group/GroupBoardPage.vue)                                 | `/group/:nodeId` 보드 페이지                   |
| [group/components/DrawingBoardSection.vue](group/components/DrawingBoardSection.vue) | 도면 + 설비 목록                               |
| [group/components/drawing/](group/components/drawing/)                               | 도면 sub-domain                                |
| [group/components/equipment/](group/components/equipment/)                           | 설비 sub-domain                                |
| [overview/](overview/)                                                               | Overview 도메인 영역 (Layout 사용)             |
| [kpi/](kpi/)                                                                         | KPI 도메인 영역 (Layout 사용)                  |
| [../../apis/dashboard/dashboardApi.ts](../../apis/dashboard/dashboardApi.ts)         | dashboard 도메인 API                           |
| [../../utils/menu.ts](../../utils/menu.ts)                                           | 메뉴 ↔ 라우트 매핑                             |
| [../../stores/menu.ts](../../stores/menu.ts)                                         | menuStore                                      |
