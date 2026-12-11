<template>
  <div class="dashboard-machine-page">
    <DashboardBoardFrame
      class="dashboard-machine-page__drawing"
      :title="stationName"
      :header-subtitle="drawingHeaderInfo.floorTitle"
      :header-subtitle-index="drawingHeaderInfo.floorIndex"
      :header-subtitle-total="drawingHeaderInfo.floorCount"
      :show-toggle="false"
    >
      <DrawingPanel
        :node-id="stationNodeId"
        :title="stationName"
        :show-toolbar="false"
        unit-status-widget
        :widget-station-id="stationNodeId"
        @update:header-info="drawingHeaderInfo = $event"
        @select-item="goToEquipment"
      />
    </DashboardBoardFrame>

    <ContentSurface class="dashboard-machine-page__tables">
      <SplitPanel :initial-width="760" :min-start-width="360" :min-end-width="360">
        <template #start>
          <UnitListPanel
            v-model:selected-unit-id="selectedUnitId"
            v-model:selected-unit-name="selectedUnitName"
            class="dashboard-machine-page__unit-list"
            :data="units"
            :loading="unitsLoading"
            :error="unitsError"
          />
        </template>
        <template #end>
          <!-- 유닛 목록과 같은 응답의 이상 태그 알람(지금 상태 기준)을 보여준다. -->
          <UnitAlarmListPanel
            class="dashboard-machine-page__alarm-list"
            :data="units"
            :loading="unitsLoading"
            :error="unitsError"
            :unit-id="selectedUnitId"
            :unit-name="selectedUnitName"
          />
        </template>
      </SplitPanel>
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getStationUnits, type StationUnitsResult } from '@/apis/dashboard/dashboardApi'
import { ContentSurface, SplitPanel } from '@/components/common/layout'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { callApi } from '@/utils/api/callApi'
import { buildRouteQuery } from '@/utils/routeQuery'

import DashboardBoardFrame from '../components/DashboardBoardFrame.vue'
import DrawingPanel from '../components/drawing/DrawingPanel.vue'
import UnitAlarmListPanel from './UnitAlarmListPanel.vue'
import UnitListPanel from './UnitListPanel.vue'

const route = useRoute()
const router = useRouter()
const drawingHeaderInfo = ref({ floorTitle: '', floorIndex: 0, floorCount: 0 })
const mapNodeTreeStore = useMapNodeTreeStore()
const stationNodeId = computed(() => {
  const { nodeCode, stationCode } = route.params
  if (typeof nodeCode !== 'string' || typeof stationCode !== 'string') return undefined
  return mapNodeTreeStore.getStationNodeIdByCode(nodeCode, stationCode)
})
const nodeChain = computed(() =>
  stationNodeId.value === undefined ? [] : mapNodeTreeStore.getMapNodeChain(stationNodeId.value),
)
const stationName = computed(() => {
  const code = route.params.stationCode
  return nodeChain.value.at(-1)?.name ?? (typeof code === 'string' ? code : '')
})

// 유닛 목록·알람 목록이 같이 쓰는 호기 유닛 상태. 헤더 자동 새로고침 주기에 맞춰 다시 받는다.
const units = ref<StationUnitsResult>()
const unitsLoading = ref(false)
const unitsError = ref(false)
let unitsRequestId = 0

async function loadUnits(showLoading: boolean): Promise<void> {
  const stationId = stationNodeId.value
  const requestId = ++unitsRequestId
  if (stationId === undefined) {
    units.value = undefined
    return
  }
  if (showLoading) unitsLoading.value = true
  const result = await callApi(() => getStationUnits(stationId), {
    // 자동 새로고침 실패는 주기마다 토스트가 쌓이지 않게 조용히 넘긴다.
    errorToast: showLoading ? { text: '호기 유닛 목록을 불러오지 못했습니다.' } : false,
  })
  // 늦게 도착한 이전 호기 응답은 버린다.
  if (requestId !== unitsRequestId) return
  // 자동 새로고침 실패 시에는 마지막으로 받은 값을 유지한다.
  if (result || showLoading) units.value = result
  unitsError.value = showLoading && result === undefined
  unitsLoading.value = false
}

watch(stationNodeId, () => loadUnits(true), { immediate: true })
useAutoRefresh(() => loadUnits(false))

async function goToEquipment(unitId: number): Promise<void> {
  const stationId = stationNodeId.value
  if (stationId === undefined) return
  const result = await callApi(() => getStationUnits(stationId), {
    errorToast: { text: '설비의 유닛 정보를 불러오지 못했습니다.' },
  })
  if (!result || stationNodeId.value !== stationId) return
  const unit = result.units?.find((unit) => unit.unitNodeId === unitId)
  if (!unit) return
  const equipmentId = unit.equipments?.length === 1 ? unit.equipments[0].equipmentId : undefined
  await router.push({
    name: 'equipment-status-data',
    query: buildRouteQuery({
      shop: result.shopNodeId,
      mainLine: result.mainLineNodeId,
      subLine: result.sublineNodeId,
      station: stationId,
      unit: unitId,
      equipmentId,
    }),
  })
}

const selectedUnitId = ref<number>()
const selectedUnitName = ref<string>()
watch(
  stationNodeId,
  () => {
    selectedUnitId.value = undefined
    selectedUnitName.value = undefined
  },
  { flush: 'sync' },
)

onMounted(async () => {
  await mapNodeTreeStore.loadMapNodeTree()
})
</script>

<style scoped lang="scss">
.dashboard-machine-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  min-height: 100%;
  overflow: hidden;

  &__drawing {
    flex: 1 1 auto;
    min-height: 0;

    :deep(.map-marker .typography) {
      font-size: 10px;
    }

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

  &__unit-list,
  &__alarm-list {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
  }
}
</style>
