<template>
  <SectionPanel class="diagnosis-reason-top5-kpi-panel" title="진단사유 Top5">
    <div class="diagnosis-reason-top5-kpi-panel__content">
      <div class="diagnosis-reason-top5-kpi-panel__chart-wrapper">
        <Chart :option="chartOption" />
      </div>
      <div class="diagnosis-reason-top5-kpi-panel__legend-list">
        <div
          v-for="item in diagnosisReasonItems"
          :key="item.label"
          class="diagnosis-reason-top5-kpi-panel__legend-row"
        >
          <span
            class="diagnosis-reason-top5-kpi-panel__legend-color"
            :style="{ backgroundColor: item.color }"
            aria-hidden="true"
          />
          <Typography
            class="diagnosis-reason-top5-kpi-panel__legend-percent"
            variant="body-md-m"
            color="var(--color-neutral-gray-900)"
            nowrap
          >
            {{ item.percent }}%
          </Typography>
          <Typography variant="body-md-r" color="var(--color-neutral-gray-900)" nowrap>
            {{ item.label }}
          </Typography>
        </div>
      </div>
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import { SectionPanel } from '@/components/common/layout'

interface DiagnosisReasonItem {
  label: string
  percent: number
  color: string
}

const diagnosisReasonItems: DiagnosisReasonItem[] = [
  { percent: 30, label: '윤활', color: '#d2e0f5' },
  { percent: 20, label: '베어링 결함', color: '#a4c1eb' },
  { percent: 20, label: '모터축 불량', color: '#4982d7' },
  { percent: 10, label: 'DC P/S 소손', color: '#1c63cd' },
  { percent: 10, label: '전류 부하 불량', color: '#023e7c' },
  { percent: 8, label: '기타', color: '#023e7c' },
]

const chartOption: ChartOption = {
  series: [
    {
      type: 'pie',
      radius: ['36%', '80%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: false,
      label: { show: false },
      labelLine: { show: false },
      data: diagnosisReasonItems.map((item) => ({
        name: item.label,
        value: item.percent,
        itemStyle: { color: item.color },
      })),
    },
  ],
}
</script>

<style scoped lang="scss">
.diagnosis-reason-top5-kpi-panel {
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
    grid-template-columns: 16px 28px max-content;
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
