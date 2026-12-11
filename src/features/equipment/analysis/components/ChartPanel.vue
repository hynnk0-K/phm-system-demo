<template>
  <section class="chart-panel">
    <ChartPanelHeader
      :chart="chart"
      :show-equipment="showEquipment"
      :stats-active="showStats"
      @update-bucket="(bucket) => emit('update-bucket', chart.chartId, bucket)"
      @candle-click="handleCandleClick"
      @stats-click="showStats = !showStats"
    >
      <template #compare>
        <CompareSelectPopover
          v-if="!chart.periodCompare"
          :chart="chart"
          :charts="charts"
          @change="(sensorIds) => emit('merge', chart.chartId, sensorIds)"
        />
      </template>
    </ChartPanelHeader>

    <!-- 진동은 차트 구성(스펙트럼 마커·기준선)과 요약표가 달라 전용 패널을 쓴다. -->
    <VibrationSeriesPanel
      v-if="isVibration"
      :sensor-id="chart.chartId"
      :kind="chart.vmKind ?? 'skip'"
      :trend="chart.trend"
      :scalar="chart.scalar"
      :summary="chart.vmSummary"
      :loading="chart.loading"
      :chart-height="CHART_HEIGHT"
    />

    <template v-else>
      <!-- 차트는 항상 그려둔 채로 스켈레톤을 위에 덮는다.
           숨기면(display:none) 컨테이너가 0이 되어 다시 보일 때 범례·축이 재배치되며 깜빡인다. -->
      <div v-show="!showStats" class="chart-panel__chart">
        <Chart zoom :option="chartOption" />
        <div v-if="chart.loading" class="chart-panel__chart-loading">
          <AppSkeleton variant="image" />
        </div>
      </div>

      <!-- 통계 뷰: 설비축 막대차트. -->
      <div v-if="showStats" class="chart-panel__stats">
        <Chart :option="barOption" />
        <div v-if="barsLoading" class="chart-panel__chart-loading">
          <AppSkeleton variant="image" />
        </div>
      </div>

      <!-- 겹쳐보기 카드는 캔들로 볼 항목을 하나 고른 뒤 모달로 본다. (캔들 조회가 센서 단위라) -->
      <CandleSeriesModal
        v-model="seriesModalOpen"
        :series="chart.series"
        :period-compare="chart.periodCompare"
        @confirm="handleCandleSeriesConfirm"
      />
      <CandleChartModal
        v-model="candleModalOpen"
        :series="candleSeries"
        :bucket="chart.bucket"
        :load="loadCandleSeries"
      />

      <StatisticsTable
        :period-compare="chart.periodCompare"
        :show-equipment="showEquipment"
        :series="chart.series"
        :loading="chart.loading"
        :highlight-sensor-id="highlightSensorId"
      />
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { PlcCandlePointResponse, PlcEquipmentBarGroup } from '@/apis/plcData/plcDataApi'
import { AppSkeleton } from '@/components/app'
import { Chart } from '@/components/common/chart'
import type { DataBucket } from '@/constants/dataBucket'

import VibrationSeriesPanel from '../../components/vibration/VibrationSeriesPanel.vue'
import { toCandleChartOption, toEquipmentBarOption, toSeriesLineOption } from '../chartOption'
import {
  type AnalysisChart,
  type AnalysisChartSeries,
  isVibrationChart,
} from '../composables/useAnalysisCharts'
import { seriesColor } from '../constants'
import CandleChartModal from './CandleChartModal.vue'
import CandleSeriesModal from './CandleSeriesModal.vue'
import ChartPanelHeader from './ChartPanelHeader.vue'
import CompareSelectPopover from './CompareSelectPopover.vue'
import StatisticsTable from './StatisticsTable.vue'

const props = defineProps<{
  chart: AnalysisChart
  // 겹쳐보기 팝오버에서 다른 카드의 데이터를 고를 수 있어야 해서 전체 목록을 받는다.
  charts: AnalysisChart[]
  // 설비를 여러 개 조회한 경우. 제목과 표에서 설비로 구분한다.
  showEquipment?: boolean
  // 다른 화면에서 이 데이터를 지정해 넘어온 경우 해당 통계 행을 강조한다.
  highlightSensorId?: number
  // 겹쳐보기 카드의 캔들 모달이 쓰는 조회 함수
  loadCandles: (
    sensorId: number,
    bucket: DataBucket,
    periodIndex?: number,
  ) => Promise<PlcCandlePointResponse[]>
  // 통계 뷰의 설비축 막대 조회 함수
  loadBars: (sensorIds: number[], bucket?: DataBucket) => Promise<PlcEquipmentBarGroup[]>
}>()

const emit = defineEmits<{
  'update-bucket': [chartId: number, bucket: DataBucket]
  'toggle-candle': [chartId: number]
  merge: [chartId: number, mergedSensorIds: number[]]
}>()

// 카드가 여러 개 쌓이는 화면이라 진동 차트도 같은 높이로 맞춘다.
const CHART_HEIGHT = 240

const isVibration = computed(() => isVibrationChart(props.chart))

// 라인차트 ↔ 통계 뷰 전환. 카드마다 개별로 토글한다.
const showStats = ref(false)
const bars = ref<PlcEquipmentBarGroup[]>([])
const barsLoading = ref(false)

// 통계 뷰가 켜져 있는 동안 시리즈/집계 단위가 바뀌면 막대를 다시 받는다.
watch(
  () =>
    [
      showStats.value,
      props.chart.bucket,
      props.chart.series.map((item) => item.sensorId).join(','),
    ] as const,
  async ([open, bucket, ids]) => {
    if (!open || !ids) return
    barsLoading.value = true
    try {
      bars.value = await props.loadBars(ids.split(',').map(Number), bucket)
    } finally {
      barsLoading.value = false
    }
  },
)

// 응답은 설비별 그룹(sensors[])이라 센서 단위로 펼쳐 막대 입력으로 만든다.
// 색은 차트 전체에서 센서 등장 순서로 매긴다.
const barOption = computed(() => {
  let colorIndex = 0

  return toEquipmentBarOption(
    bars.value.flatMap((group) =>
      (group.sensors ?? []).map((sensor) => ({
        equipmentName: group.equipmentName ?? '',
        sensorName: sensor.sensorName ?? '',
        unitCode: sensor.unitCode,
        // 막대는 기간 합산값(sensor.sumValue, summary와 같은 레벨)으로 그린다. (평균 mean 아님)
        value: sensor.sumValue ?? undefined,
        color: seriesColor(colorIndex++),
      })),
    ),
  )
})

const seriesModalOpen = ref(false)
const candleModalOpen = ref(false)
const candleSeries = ref<AnalysisChartSeries>()
const candleSeriesIndex = ref(0)

// 시리즈가 하나면 카드에서 바로 캔들로 바꾸고, 겹쳐보기면 어떤 항목을 볼지 먼저 고른다.
function handleCandleClick(): void {
  if (props.chart.series.length === 1) {
    emit('toggle-candle', props.chart.chartId)
    return
  }

  seriesModalOpen.value = true
}

function handleCandleSeriesConfirm(seriesIndex: number): void {
  candleSeriesIndex.value = seriesIndex
  candleSeries.value = props.chart.series[seriesIndex]
  candleModalOpen.value = true
}

// 시리즈 순서가 기간을 가리키는 건 기간비교 카드뿐이다.
// 겹쳐보기 카드에서는 순서가 센서를 가리키므로 기간은 항상 조회 기간(0)이다.
function loadCandleSeries(sensorId: number, bucket: DataBucket): Promise<PlcCandlePointResponse[]> {
  const periodIndex = props.chart.periodCompare ? candleSeriesIndex.value : 0

  return props.loadCandles(sensorId, bucket, periodIndex)
}

const chartOption = computed(() =>
  props.chart.candle
    ? toCandleChartOption(props.chart.candles, props.chart.series[0].sensorName)
    : toSeriesLineOption(
        props.chart.series.map((item, index) => ({
          name: item.label,
          color: seriesColor(index),
          points: item.points,
        })),
      ),
)
</script>

<style scoped lang="scss">
.chart-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;

  // 진단타입과 설비명 사이 구분점

  &__chart-loading {
    position: absolute;
    inset: 0;
    background-color: var(--color-neutral-white);
  }

  &__chart {
    position: relative;
    height: 240px;
    padding: 8px 0;
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }

  // 통계 뷰(설비축 막대). 차트와 같은 높이라 전환해도 카드 높이가 안 튄다.
  &__stats {
    position: relative;
    height: 240px;
    padding: 8px 0;
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }
}
</style>
