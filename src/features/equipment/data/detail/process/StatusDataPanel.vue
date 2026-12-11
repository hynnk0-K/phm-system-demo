<template>
  <ContentSection :title="title" class="status-data-panel">
    <template #header-right>
      <AppButton size="xs" variant="line" tone="primary" @click="emit('analyze')">
        데이터 분석
      </AppButton>
    </template>

    <SensorSeriesPanel
      :series="series"
      :value-label="sensorName"
      :unit="unitLabel"
      :load-range-summary="loadRangeSummary"
      :loading="loading"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { PlcSeriesResponse, SensorStatisticsSummaryResponse } from '@/apis/plcData/plcDataApi'
import { AppButton } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { STATUS_PARAM_DIAG_TYPE } from '@/constants/diagType'

import SensorSeriesPanel from '../../../components/SensorSeriesPanel.vue'

const props = defineProps<{
  defaultTitle?: string
  diagTypeCode?: string
  // 페이지에서 조회한 /plc-data/series 결과 (측정정보·상태차트 공통 소스)
  series?: PlcSeriesResponse
  // 범례·툴팁에 쓸 데이터명. 응답에는 이름이 없어 선택 행에서 받는다.
  sensorName?: string
  // 센서 측정 단위 코드(MEASURE_UNIT). 없으면 단위 없이 숫자만 표시한다.
  unitCode?: string
  // 차트에서 확대한 구간의 요약 통계 조회
  loadRangeSummary?: (range: {
    from: string
    to: string
  }) => Promise<SensorStatisticsSummaryResponse | undefined>
  loading?: boolean
}>()

// 단위는 직접 입력도 허용하므로, 공통코드에 없는 값은 입력값 그대로 보여준다.
const { getLabel: getUnitLabel } = useCodeOptions('MEASURE_UNIT')
const unitLabel = computed(() => (props.unitCode ? getUnitLabel(props.unitCode) : undefined))

const title = computed(() => {
  if (props.diagTypeCode === STATUS_PARAM_DIAG_TYPE) return '상태 데이터'
  if (props.diagTypeCode === 'ECM') return '예지보전 데이터'
  if (props.diagTypeCode === 'DULM') return 'PLC 백업 데이터'
  return props.defaultTitle ?? '상태 데이터'
})

const emit = defineEmits<{
  analyze: []
}>()
</script>

<style scoped lang="scss">
.status-data-panel {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;

  :deep(.content-section__body) {
    gap: 8px;
  }
}
</style>
