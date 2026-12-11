<template>
  <SectionPanel class="downtime-prevention-amount-kpi-panel" title="전체 SHOP 비가동 예방 금액">
    <div class="downtime-prevention-amount-kpi-panel__content">
      <Chart :option="chartOption" />
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { Chart, type ChartOption } from '@/components/common/chart'
import { SectionPanel } from '@/components/common/layout'

const chartOption: ChartOption = {
  grid: {
    top: 12,
    right: 16,
    bottom: 24,
    left: 28,
  },
  xAxis: {
    type: 'category',
    data: ['구동부', 'RPMS', 'PLC', 'NMS', '전장품', '조립', '전극', '활성화'],
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#dfdfdf' } },
    axisLabel: {
      color: '#555555',
      fontSize: 9,
      interval: 0,
      rotate: -18,
    },
  },
  yAxis: {
    type: 'value',
    min: 0,
    max: 300,
    interval: 100,
    axisLabel: {
      color: '#949494',
      fontSize: 9,
    },
    splitLine: { lineStyle: { color: '#efefef' } },
  },
  series: [
    {
      type: 'bar',
      data: [260, 250, 230, 220, 200, 175, 150, 112],
      barWidth: 18,
      itemStyle: { color: '#4982d7' },
    },
  ],
}
</script>

<style scoped lang="scss">
.downtime-prevention-amount-kpi-panel {
  min-width: 0;
  background-color: var(--color-secondary-navy-100);

  &__content {
    flex: 1 1 auto;
    padding: 12px 16px 16px;
  }
}
</style>
