import type { RouteRecordRaw } from 'vue-router'
import { RouterView } from 'vue-router'

import { ADMIN_MENU_CODE } from '@/utils/menu'

/**
 * 라우트 meta (MainContainer 레이아웃 제어)
 * - mainContainerFit: 높이 고정 + 내부 스크롤 (테이블·PDF 등) 미지정 시 페이지 전체 스크롤
 * - mainContainerMinWidth: 콘텐츠 최소 너비(px)
 * - mainContainerMinHeight: 콘텐츠 최소 높이(px)
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/not-found',
    name: 'not-found',
    component: () => import('@/features/common/NotFoundPage.vue'),
    meta: {
      title: '페이지를 찾을 수 없습니다',
      public: true,
    },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/features/auth/LoginPage.vue'),
    meta: {
      title: 'Login',
      public: true,
    },
  },
  {
    // SSO SSO 진입/콜백 처리. siteCode=retpg 는 콜백, 그 외는 authorize 진입.
    // SSO SSO에 등록된 /ssoLogin/retpg 콜백 주소는 유지한다.
    path: '/ssoLogin/:siteCode/:pathMatch(.*)*',
    name: 'sso-login',
    component: () => import('@/features/auth/SsoLoginPage.vue'),
    meta: {
      title: 'SSO Login',
      public: true,
    },
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      {
        // 종합현황 (대시보드 홈)
        path: '',
        name: 'home',
        component: () => import('@/features/dashboard/home/HomeBoardPage.vue'),
        meta: {
          mainContainerFit: true,
          mainContainerMinWidth: 1440,
        },
      },
      {
        // 메인라인 대시보드 (예: 전극/조립/활성화)
        path: 'mainline/:nodeCode',
        name: 'mainline',
        component: () => import('@/features/dashboard/mainline/MainlineBoardPage.vue'),
        meta: {
          mainContainerFit: true,
          mainContainerMinWidth: 1440,
        },
      },
      {
        // 서브라인 대시보드 (예: 양극 바인더믹싱)
        path: 'subline/:nodeCode',
        component: RouterView,
        meta: {
          mainContainerFit: true,
          mainContainerMinWidth: 1440,
        },
        children: [
          {
            // 메인라인과 같은 구조(도면 아래 표 없음)라 최소 높이를 두지 않는다.
            path: '',
            name: 'subline',
            component: () => import('@/features/dashboard/subline/SublineBoardPage.vue'),
          },
          {
            path: 'station/:stationCode',
            name: 'dashboard-station',
            component: () => import('@/features/dashboard/machine/MachinePage.vue'),
            // 도면 아래에 유닛·알람 표가 있어 화면이 낮으면 도면이 찌그러지므로 최소 높이를 둔다.
            meta: {
              mainContainerMinHeight: 900,
            },
          },
        ],
      },
      {
        path: 'alarm',
        name: 'alarm-list',
        component: () => import('@/features/_deprecated/alarm/AlarmListPage.vue'),
        meta: {
          mainContainerFit: true,
        },
      },
      {
        path: 'plc-monitoring/:nodeCode',
        name: 'plc-monitoring',
        component: () => import('@/features/plc-backup/PlcBackupMonitoringPage.vue'),
        meta: {
          mainContainerFit: true,
          mainContainerMinWidth: 1440,
        },
      },
      {
        // 설비 조회
        path: 'equipment',
        component: RouterView,
        children: [
          {
            path: 'info',
            name: 'equipment-info',
            component: () => import('@/features/equipment/info/EquipmentInfoPage.vue'),
            meta: {
              mainContainerFit: true,
              mainContainerMinWidth: 1440,
            },
          },
          {
            path: 'data',
            name: 'equipment-data',
            component: () => import('@/features/equipment/data/EquipmentDataPage.vue'),
            meta: {
              mainContainerFit: true,
              mainContainerMinWidth: 1440,
              mainContainerMinHeight: 900,
            },
          },
          {
            // 설비 상태 데이터 조회 (진단타입 STP = 상태 파라미터)
            path: 'status-data',
            name: 'equipment-status-data',
            component: () => import('@/features/equipment/data/EquipmentStatusDataPage.vue'),
            meta: {
              mainContainerMinHeight: 960,
              mainContainerMinWidth: 1440,
            },
          },
          {
            path: 'multi-data',
            name: 'equipment-multi-data',
            component: () => import('@/features/equipment/multi-data/EquipmentMultiDataPage.vue'),
            meta: {
              mainContainerFit: true,
              mainContainerMinWidth: 1440,
            },
          },
          {
            path: 'analysis',
            name: 'equipment-analysis',
            component: () => import('@/features/equipment/analysis/EquipmentAnalysisPage.vue'),
            meta: {
              mainContainerMinWidth: 1440,
            },
          },
          {
            path: 'alarm-history',
            name: 'equipment-alarm-history',
            component: () =>
              import('@/features/equipment/alarm-history/EquipmentAlarmHistoryPage.vue'),
            meta: {
              mainContainerFit: true,
              mainContainerMinWidth: 1440,
            },
          },
          {
            path: 'order-history',
            name: 'equipment-order-history',
            component: () =>
              import('@/features/equipment/order-history/EquipmentOrderHistoryPage.vue'),
            meta: {
              mainContainerFit: true,
              mainContainerMinWidth: 1440,
            },
          },
        ],
      },
      {
        path: 'manual',
        name: 'manual',
        component: () => import('@/features/_deprecated/manual/pages/ManualPage.vue'),
        meta: {
          mainContainerFit: true,
          mainContainerMinWidth: 1200,
        },
      },
      {
        path: 'station/:stationId',
        name: 'station-detail',
        component: () => import('@/features/station/StationDetailPage.vue'),
        meta: {
          mainContainerFit: true,
          mainContainerMinWidth: 1200,
        },
      },
      {
        path: 'admin',
        component: RouterView,
        meta: {
          menuCode: ADMIN_MENU_CODE,
          mainContainerFit: true,
        },
        children: [
          {
            path: 'common-code',
            name: 'admin-common-code',
            component: () => import('@/features/_deprecated/admin/common-code/CommonCodePage.vue'),
          },
          {
            path: 'i18n',
            name: 'admin-i18n',
            component: () => import('@/features/_deprecated/admin/i18n/I18nPage.vue'),
          },
          {
            path: 'menu',
            name: 'admin-menu',
            component: () => import('@/features/_deprecated/admin/menu/MenuPage.vue'),
          },
          {
            path: 'shop',
            name: 'admin-dashboard-map',
            component: () => import('@/features/admin/dashboard-map/DashboardMapPage.vue'),
            meta: {
              mainContainerMinWidth: 1200,
            },
          },
          {
            path: 'sensor-bulk',
            name: 'admin-sensor-bulk',
            component: () => import('@/features/admin/sensor-bulk/SensorBulkPage.vue'),
          },
          {
            path: 'equipment',
            name: 'admin-equipment',
            component: () => import('@/features/admin/equipment/EquipmentPage.vue'),
          },
          {
            path: 'tree',
            name: 'admin-tree',
            component: () => import('@/features/_deprecated/admin/tree/TreePage.vue'),
          },
          {
            path: 'diag-type',
            name: 'admin-diag-type',
            component: () => import('@/features/_deprecated/admin/diag-type/DiagTypePage.vue'),
          },
          {
            path: 'history',
            name: 'admin-history',
            component: () => import('@/features/_deprecated/admin/history/HistoryPage.vue'),
          },
          {
            path: 'system-connection',
            name: 'admin-system-connection',
            component: () => import('@/features/admin/system-connection/SystemConnectionPage.vue'),
          },
          {
            path: 'plc',
            name: 'admin-plc',
            component: () => import('@/features/_deprecated/admin/plc/PlcPage.vue'),
          },
          {
            path: 'users',
            name: 'admin-users',
            component: () => import('@/features/admin/users/UsersPage.vue'),
          },
        ],
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/not-found',
  },
]
