<template>
  <div class="period-alarm-bar-chart" aria-label="설비별 전일 대비 알람 건수">
    <PeriodAlarmChartHeader title="금일 발생 총 알람건 비교" />

    <div class="period-alarm-bar-chart__body">
      <div v-for="item in chartItems" :key="item.label" class="period-alarm-bar-chart__row">
        <span
          class="period-alarm-bar-chart__legend"
          :style="{ backgroundColor: item.color }"
          aria-hidden="true"
        />
        <Typography
          class="period-alarm-bar-chart__label"
          variant="label-md-m"
          color="var(--color-neutral-black)"
          line-height="1"
          nowrap
        >
          {{ item.label }}
        </Typography>
        <div class="period-alarm-bar-chart__track" aria-hidden="true">
          <span class="period-alarm-bar-chart__axis" />
          <span
            class="period-alarm-bar-chart__bar"
            :style="{ width: item.currentWidth, backgroundColor: item.color }"
          />
          <span
            class="period-alarm-bar-chart__previous"
            :class="{
              'period-alarm-bar-chart__previous--under': item.previousUnderCurrent,
            }"
            :style="{ width: item.previousWidth, backgroundColor: item.trackColor }"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { DiagTypeDailyCount } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import PeriodAlarmChartHeader from '@/features/_deprecated/dashboard/overview/PeriodAlarmChartHeader.vue'

const props = defineProps<{
  items: DiagTypeDailyCount[]
}>()

const chartColors = [
  {
    color: 'var(--color-primary-500)',
    trackColor: 'var(--color-primary-100)',
  },
  {
    color: 'var(--color-system-warning-500)',
    trackColor: 'var(--color-system-warning-100)',
  },
  {
    color: 'var(--color-system-success-500)',
    trackColor: 'var(--color-system-success-100)',
  },
  {
    color: 'var(--color-secondary-navy-900)',
    trackColor: 'var(--color-secondary-navy-500)',
  },
]

const MAX_BAR_WIDTH_PERCENT = 72

const maxCount = computed(() =>
  Math.max(1, ...props.items.flatMap((item) => [item.todayCount ?? 0, item.yesterdayCount ?? 0])),
)

const chartItems = computed(() =>
  props.items.map((item, index) => {
    const todayCount = item.todayCount ?? 0
    const yesterdayCount = item.yesterdayCount ?? 0
    const colors = chartColors[index % chartColors.length]

    return {
      label: item.diagTypeCode ?? '-',
      color: colors.color,
      trackColor: colors.trackColor,
      currentWidth: `${(todayCount / maxCount.value) * MAX_BAR_WIDTH_PERCENT}%`,
      previousWidth: `${(yesterdayCount / maxCount.value) * MAX_BAR_WIDTH_PERCENT}%`,
      previousUnderCurrent: yesterdayCount >= todayCount,
    }
  }),
)
</script>

<style scoped lang="scss">
.period-alarm-bar-chart {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  padding: 14px 14px 8px;

  &__body {
    display: grid;
    grid-template-rows: repeat(4, 14px);
    align-content: center;
    row-gap: 7px;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    padding: 6px 10px 0;
  }

  &__row {
    display: grid;
    grid-template-columns: 14px 56px minmax(112px, 1fr);
    align-items: center;
    column-gap: 7px;
    min-width: 0;
  }

  &__legend {
    width: 14px;
    height: 14px;
    border-radius: 4px;
  }

  &__track {
    position: relative;
    height: 8px;
    min-width: 0;
  }

  &__axis {
    position: absolute;
    top: -5px;
    bottom: -5px;
    left: 0;
    width: 1px;
    background-color: var(--color-neutral-gray-300);
  }

  &__bar {
    position: absolute;
    top: 0;
    left: 0;
    height: 8px;
    border-radius: 0 8px 8px 0;
    z-index: 2;
  }

  &__previous {
    position: absolute;
    top: 0;
    left: 0;
    height: 8px;
    z-index: 3;

    &--under {
      z-index: 1;
    }
  }
}
</style>
