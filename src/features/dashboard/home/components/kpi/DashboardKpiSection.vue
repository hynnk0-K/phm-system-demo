<template>
  <ContentSurface class="dashboard-kpi-section">
    <DiagnosisListKpiPanel :diagnosis="pm40Overview.diagnosis" />
    <NotiSummaryKpiPanel :noti="pm40Overview.noti" />
    <NgRatioKpiPanel :items="ngItems" />
    <NgFieldKpiPanel :items="ngItems" />
  </ContentSurface>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { getPm40Overview, type Pm40OverviewResponse } from '@/apis/dashboard/dashboardApi'
import { ContentSurface } from '@/components/common/layout'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { callApi } from '@/utils/api/callApi'

import DiagnosisListKpiPanel from './DiagnosisListKpiPanel.vue'
import NgFieldKpiPanel from './NgFieldKpiPanel.vue'
import NgRatioKpiPanel from './NgRatioKpiPanel.vue'
import NotiSummaryKpiPanel from './NotiSummaryKpiPanel.vue'

const pm40Overview = ref<Pm40OverviewResponse>({})

// ngBreakdown 의 측정종류 코드 → 라벨(진동/온도 등)은 진단/데이터타입 트리에서 가져온다.
const { getLabel } = useDiagDataTypeOptions()

// NG 비율(도넛) / NG-분야(목록) 두 패널이 같은 ngBreakdown 을 공유한다 (count desc 정렬은 API 기준).
const ngItems = computed(() =>
  (pm40Overview.value.ngBreakdown ?? []).map((item) => ({
    label: item.measurementTypeCode ? getLabel(item.measurementTypeCode) : '-',
    ratio: item.ratio ?? 0,
    count: item.count ?? 0,
    location: item.location ?? '',
  })),
)

async function loadPm40Overview(): Promise<void> {
  const result = await callApi(() => getPm40Overview(), {
    errorToast: { text: 'PM4.0 종합현황을 불러오지 못했습니다.' },
  })
  if (!result) return

  pm40Overview.value = result
}

onMounted(loadPm40Overview)

useAutoRefresh(loadPm40Overview)
</script>

<style scoped lang="scss">
.dashboard-kpi-section {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  height: 244px;
  padding: 16px;
}
</style>
