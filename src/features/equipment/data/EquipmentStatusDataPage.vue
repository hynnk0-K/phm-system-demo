<template>
  <div class="equipment-status-data-page">
    <PageHeaderContent>
      <EquipmentDataFilter
        :filters="filters"
        status-param
        hide-diag-type
        hide-unit
        single-node
        @update-filter="updateFilter"
        @reset="handleReset"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="equipment-status-data-page__content" padding="16px">
      <MapPanel
        class="equipment-status-data-page__map"
        :equipment-id="appliedEquipmentId"
        :marker-params="markerParams"
        :selected-link-id="selection?.sensorId"
        @select="handleMarkerSelect"
      />

      <DetailSection
        :selection="selection"
        :period-start="filters.periodStart"
        :period-end="filters.periodEnd"
      />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
// 상태 파라미터(진단타입 STP) 전용 화면.
// 설비 데이터 조회와 조회 결과 영역(목록 표 → 설비 도면)만 다르고 필터/상세는 그대로 공유한다.
import { computed, ref } from 'vue'

import type { PlantMapAreaResponse, PlantMapMarkerParams } from '@/apis/dashboard/dashboardApi'
import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { STATUS_PARAM_DIAG_TYPE } from '@/constants/diagType'
import { toFilterId, toFilterValues } from '@/utils/convert'
import { recentMinutesRange } from '@/utils/date'

import { EQUIPMENT_DATA_FILTER_CASCADE, EQUIPMENT_DATA_FILTER_FIELDS } from './constants'
import DetailSection from './detail/DetailSection.vue'
import EquipmentDataFilter from './EquipmentDataFilter.vue'
import MapPanel from './overview/MapPanel.vue'
import type { EquipmentDataFilterKey, EquipmentDataSelection } from './types'

const [periodStart, periodEnd] = recentMinutesRange(10)

const selection = ref<EquipmentDataSelection>()

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<EquipmentDataFilterKey>({
    fields: EQUIPMENT_DATA_FILTER_FIELDS.filter(({ key }) => key !== 'unit'),
    cascade: EQUIPMENT_DATA_FILTER_CASCADE.map((chain) => chain.filter((key) => key !== 'unit')),
    // 상태 파라미터 화면이므로 진단타입은 STP를 기본 선택으로 둔다. (초기화 시에도 복원)
    defaults: { periodStart, periodEnd, diagnosisType: STATUS_PARAM_DIAG_TYPE },
    consumeQuery: true,
    onSearch: () => {
      selection.value = undefined
    },
  })

const { toDataTypeIds } = useDiagDataTypeOptions()

// 도면/마커는 조회 시점의 설비 기준으로 불러온다. (설비는 단일 선택)
const appliedEquipmentId = computed(() => toFilterId(appliedFilters.equipmentId))

// 마커 조회 파라미터. 노드는 단일 ID, 진단/데이터타입·알람레벨은 다중이다.
// 데이터타입만 코드가 아니라 id(info_diag_data_type.id)를 받는다.
const markerParams = computed<PlantMapMarkerParams>(() => ({
  shopId: toFilterId(appliedFilters.shop),
  mainlineId: toFilterId(appliedFilters.mainLine),
  sublineId: toFilterId(appliedFilters.subLine),
  stationId: toFilterId(appliedFilters.station),
  diagTypeCodes: toFilterValues(appliedFilters.diagnosisType),
  dataTypeIds: toDataTypeIds(toFilterValues(appliedFilters.dataType)),
  alarmLevels: toFilterValues(appliedFilters.alarmLevel),
}))

// 마커 = 센서. 도면 마커는 상태 파라미터 센서라 진동 차트 분기용 nodeType은 필요 없다.
function handleMarkerSelect(area: PlantMapAreaResponse): void {
  if (area.linkType !== 'SENSOR' || area.linkId === undefined) return

  selection.value = {
    sensorId: area.linkId,
    sensorName: area.title ?? '',
    diagTypeCode: STATUS_PARAM_DIAG_TYPE,
    equipmentId: appliedEquipmentId.value,
    stationNodeId: toFilterId(appliedFilters.station),
  }
}
</script>

<style scoped lang="scss">
.equipment-status-data-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__content {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  // 도면은 상세와 영역을 나눠 쓰되, 너무 눌리지 않게 최소 높이를 준다. (부족하면 페이지 전체 스크롤)
  &__map {
    flex: 1 1 0;
    min-height: 480px;
  }
}
</style>
