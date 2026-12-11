<template>
  <SectionPanel class="diagnosis-list-kpi-panel" title="진단목록">
    <div class="diagnosis-list-kpi-panel__list">
      <div v-for="item in items" :key="item.label" class="diagnosis-list-kpi-panel__row">
        <Typography variant="body-md-m" color="var(--color-neutral-gray-900)" nowrap>
          {{ item.label }}
        </Typography>
        <Typography variant="label-md-sb" color="var(--color-neutral-black)" nowrap>
          {{ item.value }}
        </Typography>
      </div>
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { DiagnosisSummary } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'

const props = defineProps<{ diagnosis?: DiagnosisSummary }>()

function formatNumber(value: number | undefined, unit: string): string {
  return value != null ? `${value.toLocaleString()}${unit}` : '-'
}

const items = computed(() => [
  { label: '양산시작일', value: props.diagnosis?.productionStartDate ?? '-' },
  {
    label: '누적 비가동 예방 시간',
    value: formatNumber(props.diagnosis?.cumulativePreventedDowntimeMinutes, '분'),
  },
  { label: '누적 조치 건수', value: formatNumber(props.diagnosis?.cumulativeActionCount, '건') },
  {
    label: '진단 정확도',
    value:
      props.diagnosis?.diagnosisAccuracyPercent != null
        ? `${props.diagnosis.diagnosisAccuracyPercent}%`
        : '-',
  },
])
</script>

<style scoped lang="scss">
.diagnosis-list-kpi-panel {
  min-width: 0;
  background-color: var(--color-secondary-navy-100);

  &__list {
    display: flex;
    flex-direction: column;
    padding: 10px;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 8px;
  }
}
</style>
