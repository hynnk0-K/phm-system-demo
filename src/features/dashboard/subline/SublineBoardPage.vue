<template>
  <div class="subline-board-page">
    <!-- 상단 요약: 이 서브라인 단위(nodeType=SUBLINE)로 Total·알람건 비교를 보여준다. -->
    <AppCollapseTransition :visible="!isSummaryExpanded" class="subline-board-page__summary">
      <div class="subline-board-page__summary-content">
        <DashboardOverviewSection
          :group-node-items="groupNodeItems"
          :selected-node-id="nodeId"
          :show-alarm-tabs="false"
          :alarm-title="nodeTitle"
          group-node-type="SUBLINE"
        />
      </div>
    </AppCollapseTransition>

    <!-- 메인라인과 같은 구조: 왼쪽 호기 목록 + 오른쪽 도면. 목록에서 고른 호기의 도면 팝업이 열린다. -->
    <div class="subline-board-page__board">
      <StationNodeListPanel v-model:selected-station-id="selectedStationId" :node-id="nodeId" />

      <DashboardBoardFrame
        v-model:expanded="isSummaryExpanded"
        class="subline-board-page__drawing"
        :class="{ 'subline-board-page__drawing--expanded': isSummaryExpanded }"
        :title="nodeTitle"
        :header-subtitle="drawingHeaderInfo.floorTitle"
        :header-subtitle-index="drawingHeaderInfo.floorIndex"
        :header-subtitle-total="drawingHeaderInfo.floorCount"
      >
        <div class="subline-board-page__drawing-body">
          <DrawingPanel
            :node-id="nodeId"
            :title="nodeTitle"
            :show-toolbar="false"
            :active-link-id="selectedStationId"
            @update:header-info="drawingHeaderInfo = $event"
            @select-item="goToMachine"
          />
        </div>
      </DashboardBoardFrame>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { type DashboardOverviewResponse, getDashboardOverview } from '@/apis/dashboard/dashboardApi'
import { AppCollapseTransition } from '@/components/app'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { useRouteNodeId } from '@/composables/useRouteNodeId'
import DashboardBoardFrame from '@/features/dashboard/components/DashboardBoardFrame.vue'
import DrawingPanel from '@/features/dashboard/components/drawing/DrawingPanel.vue'
import DashboardOverviewSection from '@/features/dashboard/components/overview/DashboardOverviewSection.vue'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { callApi } from '@/utils/api/callApi'

import StationNodeListPanel from './StationNodeListPanel.vue'

interface DrawingHeaderInfo {
  floorTitle: string
  floorIndex: number
  floorCount: number
}

const mapNodeTreeStore = useMapNodeTreeStore()
const router = useRouter()

async function goToMachine(stationId: number): Promise<void> {
  const stationCode = mapNodeTreeStore.getNodeCodeById(stationId)
  if (!stationCode) return
  await router.push({ name: 'dashboard-station', params: { stationCode } })
}
const drawingHeaderInfo = ref<DrawingHeaderInfo>({
  floorTitle: '',
  floorIndex: 0,
  floorCount: 0,
})

// URL 의 :nodeCode(서브라인 code) → 내부 노드 id
const nodeId = useRouteNodeId('SUBLINE')

// 호기 목록에서 선택한 호기 — 도면 마커 활성화용. 서브라인이 바뀌면 초기화
const selectedStationId = ref<number>()
// 선택한 설비명 — 알람 목록 헤더 라벨에 표시 (StationListPanel 의 설비 행에서 올려받음)
const selectedEquipmentName = ref<string>()
watch(nodeId, () => {
  selectedStationId.value = undefined
  selectedEquipmentName.value = undefined
})

// 서브라인은 메뉴에 없는 노드라 도면 제목은 맵노드 트리에서 가져온다.
const nodeTitle = computed(() => {
  if (nodeId.value === undefined) return ''
  return mapNodeTreeStore.getMapNodeChain(nodeId.value).at(-1)?.name ?? ''
})

// 상단 요약 — 이 서브라인 단위로 조회한다. (메인라인 화면은 MAINLINE 단위)
const groupNodeItems = ref<DashboardOverviewResponse[]>([])
const isSummaryExpanded = ref(false)

async function loadDashboardOverview(): Promise<void> {
  const sublineId = nodeId.value
  // 서브라인 id는 맵노드 트리를 받은 뒤 정해지므로, 아직 없으면 정해질 때(watch) 조회한다.
  if (sublineId === undefined) return

  const result = await callApi(
    () => getDashboardOverview({ nodeType: 'SUBLINE', nodeId: sublineId }),
    { errorToast: { text: '종합현황을 불러오지 못했습니다.' } },
  )
  if (!result || nodeId.value !== sublineId) return

  groupNodeItems.value = result
}

watch(nodeId, loadDashboardOverview, { immediate: true })
useAutoRefresh(loadDashboardOverview)
</script>

<style scoped lang="scss">
.subline-board-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  min-height: 100%;
  overflow: hidden;

  &__summary {
    flex: 0 0 auto;
    min-width: 0;
  }

  &__summary-content {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &__board {
    display: flex;
    gap: 16px;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
  }

  // 메인라인 DrawingBoardSection 과 같은 도면 프레임 스타일
  &__drawing {
    flex: 1 1 auto;
    min-width: 0;

    &--expanded {
      height: 100%;
      min-height: 0;
    }
  }

  &__drawing-body {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    background-color: var(--color-neutral-gray-100);
    overflow: hidden;

    :deep(.drawing-panel) {
      flex: 1 1 auto;
      width: 100%;
      min-height: 0;
    }
  }

  &__tables {
    display: flex;
    flex: 0 0 340px;
    min-height: 0;
    padding: 16px;
  }

  &__station-list,
  &__alarm-list {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
  }
}
</style>
