<template>
  <SectionPanel class="ng-ratio-kpi-panel" title="PM40 NG비율">
    <div class="ng-ratio-kpi-panel__content">
      <div class="ng-ratio-kpi-panel__chart-wrapper">
        <Chart :option="chartOption" />
      </div>
      <div class="ng-ratio-kpi-panel__legend-list">
        <div v-for="row in legendRows" :key="row.label" class="ng-ratio-kpi-panel__legend-row">
          <span
            class="ng-ratio-kpi-panel__legend-color"
            :style="{ backgroundColor: row.color }"
            aria-hidden="true"
          />
          <Typography
            class="ng-ratio-kpi-panel__legend-percent"
            variant="body-md-m"
            color="var(--color-neutral-gray-900)"
            nowrap
          >
            {{ row.ratio }}%
          </Typography>
          <Typography variant="body-md-r" color="var(--color-neutral-gray-900)" nowrap>
            {{ row.label }}
          </Typography>
        </div>
      </div>
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import { SectionPanel } from '@/components/common/layout'

interface NgRatioItem {
  label: string
  ratio: number
}

const props = withDefaults(defineProps<{ items?: NgRatioItem[] }>(), {
  items: () => [],
})

// NG 비율 도넛/범례 색상 팔레트 (count desc 순서대로 진한색 → 연한색)
const PALETTE = ['#023e7c', '#1c63cd', '#4982d7', '#a4c1eb', '#d2e0f5']

const legendRows = computed(() =>
  props.items.map((item, index) => ({
    label: item.label,
    ratio: item.ratio,
    color: PALETTE[index % PALETTE.length],
  })),
)

const chartOption = computed<ChartOption>(() => ({
  series: [
    {
      type: 'pie',
      radius: ['36%', '80%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      label: { show: false },
      labelLine: { show: false },
      data: legendRows.value.map((row) => ({
        name: row.label,
        value: row.ratio,
        itemStyle: { color: row.color },
      })),
    },
  ],
}))
</script>

<style scoped lang="scss">
.ng-ratio-kpi-panel {
  min-width: 0;
  background-color: var(--color-secondary-navy-100);

  &__content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    flex: 1 1 auto;
    min-height: 0;
    padding: 0 40px;
  }

  &__chart-wrapper {
    width: 136px;
    height: 136px;
    flex: 0 0 auto;
  }

  &__legend-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: 0 0 auto;
  }

  &__legend-row {
    display: grid;
    grid-template-columns: 16px 36px max-content;
    align-items: center;
    gap: 10px;
    padding: 2px 0;
  }

  &__legend-color {
    width: 16px;
    height: 16px;
    border-radius: 3px;
  }
}
</style>
