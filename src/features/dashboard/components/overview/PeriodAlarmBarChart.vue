<template>
  <div class="period-alarm-bar-chart" aria-label="진단타입별 전일 대비 금일 알람 건수">
    <PeriodAlarmChartHeader
      title="금일 발생 총 알람건 비교"
      :previous-date="previousDate"
      :current-date="currentDate"
      :show-title="showTitle"
    />

    <div class="period-alarm-bar-chart__body">
      <Chart :option="barChartOption" />

      <div class="period-alarm-bar-chart__legend" :style="legendStyle" aria-label="차트 범례">
        <button
          v-for="item in legendItems"
          :key="item.label"
          type="button"
          class="period-alarm-bar-chart__legend-item"
          :class="{ 'period-alarm-bar-chart__legend-item--dimmed': isLegendDimmed(item.label) }"
          :aria-pressed="selectedLabel === item.label"
          @click="toggleLegend(item.label)"
        >
          <span
            class="period-alarm-bar-chart__legend-marker"
            :style="{ backgroundColor: item.color }"
            aria-hidden="true"
          />
          <Typography
            variant="body-xs-m"
            color="var(--color-neutral-black)"
            line-height="1"
            ellipsis
            :title="item.label"
          >
            {{ item.label }}
          </Typography>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import dayjs from 'dayjs'
import { computed, ref } from 'vue'

import type { DiagTypeDailyCount } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import { Chart, type ChartOption } from '@/components/common/chart'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import {
  ALARM_CHART_GRID_BOTTOM,
  ALARM_CHART_GRID_TOP,
  createAlarmCountYAxis,
} from '@/features/dashboard/components/overview/alarmCountAxis'
import PeriodAlarmChartHeader from '@/features/dashboard/components/overview/PeriodAlarmChartHeader.vue'
import { DATE_FORMAT } from '@/utils/date'

const props = withDefaults(
  defineProps<{
    items: DiagTypeDailyCount[]
    showTitle?: boolean
  }>(),
  {
    showTitle: true,
  },
)

// 진단타입 코드 → 명칭 (/diag-data-types/tree 기준)
const { getLabel: getDiagTypeLabel } = useDiagDataTypeOptions()

// 헤더에 표시할 전일/금일 날짜 (YYYY.MM.DD)
const currentDate = dayjs().format(DATE_FORMAT)
const previousDate = dayjs().subtract(1, 'day').format(DATE_FORMAT)

// 진단타입별 색상. color=금일(진한), trackColor=전일(연한).
// 진단타입은 통상 10개 이하라 10색을 두고, 초과 시 순환한다.
const chartColors = [
  { color: '#1c63cd', trackColor: '#a9c6ef' },
  { color: '#f5a623', trackColor: '#fbe3bb' },
  { color: '#2bb673', trackColor: '#bfe8d4' },
  { color: '#0f2a4a', trackColor: '#9fb2c6' },
  { color: '#7c4dff', trackColor: '#d6c8ff' },
  { color: '#0aa2c0', trackColor: '#b3e3ec' },
  { color: '#e0533d', trackColor: '#f6c8c0' },
  { color: '#d6409f', trackColor: '#f3c2e2' },
  { color: '#8a9a1b', trackColor: '#dde1a6' },
  { color: '#5a6b8c', trackColor: '#c4ccda' },
]

// 막대 위 모서리 둥글기. 폭(최대 28px)이 좁아 10이면 윗부분이 반원처럼 보여 사각형 느낌이 나게 작게 둔다.
const BAR_RADIUS = [4, 4, 0, 0]

const CHART_FONT_FAMILY = 'Inter, Pretendard, sans-serif'

// 막대 상단 건수 라벨 (0은 숨김). offset 의 y(두 번째 값)를 키우면 라벨이 아래로 내려간다.
const barValueLabel = {
  show: true,
  position: 'top',
  offset: [0, 4],
  color: '#555555',
  fontFamily: CHART_FONT_FAMILY,
  fontSize: 10,
  formatter: (params: { value: number }) => (params.value ? String(params.value) : ''),
}

const categories = computed(() =>
  props.items.map((item, index) => {
    const colors = chartColors[index % chartColors.length]
    return {
      label: item.diagTypeCode ? getDiagTypeLabel(item.diagTypeCode) : '-',
      today: item.todayCount ?? 0,
      yesterday: item.yesterdayCount ?? 0,
      color: colors.color,
      trackColor: colors.trackColor,
    }
  }),
)

// 오른쪽 범례: 진단타입 → 색상 (line 차트와 동일한 오른쪽 세로 범례)
const legendItems = computed(() =>
  categories.value.map((item) => ({ label: item.label, color: item.color })),
)

// 범례 클릭 시 그 진단타입만 보여준다. 같은 범례를 다시 누르면 전체로 돌아간다.
const selectedLabel = ref<string>()

// 탭 이동 등으로 선택한 진단타입이 목록에서 사라지면 전체를 보여준다.
const visibleCategories = computed(() => {
  const selected = categories.value.filter((item) => item.label === selectedLabel.value)
  return selected.length > 0 ? selected : categories.value
})

function toggleLegend(label: string): void {
  selectedLabel.value = selectedLabel.value === label ? undefined : label
}

function isLegendDimmed(label: string): boolean {
  return visibleCategories.value.every((item) => item.label !== label)
}

// 차트 그리기 영역의 좌우 여백(px). 범례도 같은 여백을 써서 칸 위치를 맞춘다.
const GRID_LEFT = 32
const GRID_RIGHT = 8

// 범례를 차트 x축 칸과 같은 수·같은 폭의 그리드로 놓아, 각 범례가 자기 막대의 가운데 아래에 오게 한다.
// (범례로 하나만 고르면 차트는 한 칸만 남아 가운데로 모이므로 그때는 맞추지 않는다)
const legendStyle = computed(() => ({
  gridTemplateColumns: `repeat(${Math.max(legendItems.value.length, 1)}, minmax(0, 1fr))`,
  paddingLeft: `${GRID_LEFT}px`,
  paddingRight: `${GRID_RIGHT}px`,
}))

const barChartOption = computed<ChartOption>(() => ({
  animation: false,
  grid: {
    top: ALARM_CHART_GRID_TOP,
    right: GRID_RIGHT,
    bottom: ALARM_CHART_GRID_BOTTOM,
    left: GRID_LEFT,
    containLabel: false,
  },
  xAxis: {
    type: 'category',
    data: visibleCategories.value.map((item) => item.label),
    axisTick: { show: false },
    axisLine: {
      lineStyle: { color: '#dfdfdf' },
    },
    // 진단타입 이름은 아래 범례에 있으므로 x축 글자는 숨긴다.
    axisLabel: { show: false },
  },
  // 꺾은선 차트와 같은 y축 간격을 쓴다.
  yAxis: createAlarmCountYAxis(
    Math.max(0, ...visibleCategories.value.flatMap((item) => [item.today, item.yesterday])),
  ),
  // 막대 두 개(전일·금일)가 한 칸에 나란히 서고 x축 글자는 두 자리의 가운데에 찍힌다.
  // 한쪽이 전부 0이면 빈자리만 남아 막대가 글자 옆으로 치우치므로, 값이 하나도 없는 쪽은 빼서 가운데 오게 한다.
  series: barSeries.value,
}))

const barSeries = computed(() => {
  const series = [
    {
      name: '전일',
      type: 'bar',
      barGap: '20%',
      barCategoryGap: '45%',
      // 막대가 하나만 남아도 칸 폭만큼 넓어지지 않게 최대 폭을 둔다.
      barMaxWidth: 28,
      label: barValueLabel,
      data: visibleCategories.value.map((item) => ({
        value: item.yesterday,
        itemStyle: { color: item.trackColor, borderRadius: BAR_RADIUS },
      })),
      z: 1,
    },
    {
      name: '금일',
      type: 'bar',
      barGap: '20%',
      barCategoryGap: '45%',
      // 막대가 하나만 남아도 칸 폭만큼 넓어지지 않게 최대 폭을 둔다.
      barMaxWidth: 28,
      label: barValueLabel,
      data: visibleCategories.value.map((item) => ({
        value: item.today,
        itemStyle: { color: item.color, borderRadius: BAR_RADIUS },
      })),
      z: 2,
    },
  ]
  const withValues = series.filter((item) => item.data.some((point) => point.value > 0))
  // 둘 다 0이면 축만 그리도록 원래 두 시리즈를 그대로 둔다.
  return withValues.length > 0 ? withValues : series
})
</script>

<style scoped lang="scss">
.period-alarm-bar-chart {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  padding: 14px 14px 8px;

  // 차트 위, 범례 아래로 쌓는다. (차트가 남는 높이를 모두 쓴다)
  &__body {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    gap: 4px;
  }

  // 범례는 차트 아래에 x축 칸과 같은 그리드로 놓는다. (열 수·좌우 여백은 legendStyle)
  &__legend {
    display: grid;
    flex: 0 0 auto;
    column-gap: 4px;
  }

  // 칸 가운데에 두고, 이름이 칸보다 길면 말줄임한다.
  &__legend-item {
    display: flex;
    align-items: center;
    justify-self: center;
    gap: 4px;
    max-width: 100%;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;

    // 선택되지 않은 범례는 흐리게 표시
    &--dimmed {
      opacity: 0.35;
    }
  }

  &__legend-marker {
    flex: 0 0 auto;
    width: 10px;
    height: 10px;
    border-radius: 2px;
  }
}
</style>
