<template>
  <div ref="chartRef" class="chart" />
</template>

<script setup lang="ts">
import {
  BarChart,
  CandlestickChart,
  HeatmapChart,
  LineChart,
  PieChart,
  ScatterChart,
} from 'echarts/charts'
import {
  DataZoomComponent,
  GridComponent,
  LegendComponent,
  ToolboxComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components'
import { type ECharts, type EChartsCoreOption, init, use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { withChartSliders } from './chartSlider'

export type ChartOption = EChartsCoreOption

// 확대(dataZoom)로 지금 보이는 X축 구간. 카테고리 축 기준 첫·마지막 데이터 인덱스(포함)다.
export interface ChartZoomRange {
  startIndex: number
  endIndex: number
}

const DEFAULT_FONT_FAMILY = 'Pretendard, sans-serif'

function zoomToolboxFeature(saveName: string) {
  return {
    dataZoom: { yAxisIndex: 'none', title: { zoom: '영역 줌 (드래그)', back: '줌 되돌리기' } },
    restore: { title: '초기화' },
    saveAsImage: { title: '이미지 저장', name: saveName },
  }
}

// 차트 공통 기본값 주입
function withChartDefaults(option: ChartOption, zoom: boolean, saveName: string): ChartOption {
  const result: ChartOption = { ...option }

  const { textStyle } = result
  result.textStyle =
    textStyle && typeof textStyle === 'object' && !Array.isArray(textStyle)
      ? { fontFamily: DEFAULT_FONT_FAMILY, ...textStyle }
      : { fontFamily: DEFAULT_FONT_FAMILY }

  const { tooltip } = result
  if (tooltip && typeof tooltip === 'object' && !Array.isArray(tooltip)) {
    result.tooltip = { appendToBody: true, ...tooltip }
  }

  // zoom=true면 dataZoom(휠)과 toolbox feature를 주입
  if (zoom) {
    // 드래그는 영역 확대(dataZoomSelect)에 쓰므로 inside 줌의 드래그 이동은 끄고 휠 확대만 남긴다.
    result.dataZoom = result.dataZoom ?? [
      { type: 'inside', filterMode: 'none', moveOnMouseMove: false },
    ]
    const position =
      result.toolbox && typeof result.toolbox === 'object' && !Array.isArray(result.toolbox)
        ? result.toolbox
        : { top: 0, right: 8, itemSize: 12, itemGap: 8 }
    result.toolbox = { ...position, feature: zoomToolboxFeature(saveName) }
  }

  return result
}

const props = withDefaults(
  defineProps<{
    option: ChartOption
    autoresize?: boolean
    zoom?: boolean
    saveName?: string
  }>(),
  {
    autoresize: true,
    zoom: false,
    saveName: 'chart',
  },
)

const emit = defineEmits<{
  // 데이터 포인트 클릭. 시리즈명과 클릭된 data 항목을 그대로 전달한다.
  'point-click': [payload: { seriesName?: string; data: unknown }]
  // zoom=true일 때 보이는 X축 구간이 바뀌면 알린다. 전체 구간이 보이면 null.
  'zoom-change': [range: ChartZoomRange | null]
}>()

use([
  BarChart,
  CandlestickChart,
  DataZoomComponent,
  GridComponent,
  HeatmapChart,
  LegendComponent,
  LineChart,
  PieChart,
  ScatterChart,
  ToolboxComponent,
  TooltipComponent,
  VisualMapComponent,
  CanvasRenderer,
])

const chartRef = ref<HTMLDivElement>()
let chart: ECharts | undefined
let resizeObserver: ResizeObserver | undefined

const resolvedOption = computed(() => withChartDefaults(props.option, props.zoom, props.saveName))

function getDisplayOption(): ChartOption {
  const element = chartRef.value
  return props.zoom && element
    ? withChartSliders(resolvedOption.value, element.clientHeight)
    : resolvedOption.value
}

function renderChart(): void {
  if (!chartRef.value) {
    return
  }

  chart = init(chartRef.value)
  chart.setOption(getDisplayOption())
  activateDragZoom()
  chart.on('click', (params) => {
    emit('point-click', { seriesName: params.seriesName, data: params.data })
  })
  // 툴박스 "초기화"는 영역 줌 모드도 풀어버리므로 다시 켠다.
  chart.on('restore', () => {
    activateDragZoom()
    emit('zoom-change', null)
  })
  chart.on('datazoom', emitZoomChange)
  chart.on('legendselectchanged', handleLegendSelectChanged)
}

function hasBarSeries(): boolean {
  const { series } = props.option
  const list = Array.isArray(series) ? series : [series]
  return list.some((item) => isRecord(item) && item.type === 'bar')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// 막대 그래프 범례: 누른 항목만 보여주고, 그 항목만 보이는 상태에서 다시 누르면 전체를 보여준다.
// (ECharts 기본 동작은 누른 항목 하나만 끄는 것이라 직접 바꾼다)
function handleLegendSelectChanged(params: unknown): void {
  if (!chart || !hasBarSeries() || !isRecord(params) || !isRecord(params.selected)) return
  const { name, selected } = params
  if (typeof name !== 'string') return

  const names = Object.keys(selected)
  // ECharts가 이미 토글한 뒤의 상태다. 전부 꺼졌다면 '그 항목만 보이던 상태'에서 다시 누른 것.
  const allOff = names.every((item) => selected[item] === false)
  if (allOff) {
    chart.dispatchAction({ type: 'legendAllSelect' })
    return
  }
  names.forEach((item) => {
    chart?.dispatchAction({ type: item === name ? 'legendSelect' : 'legendUnSelect', name: item })
  })
}

// 툴박스 영역 줌(돋보기)을 켠 상태로 시작해 아이콘을 누르지 않아도 드래그한 영역이 확대되게 한다.
// setOption(notMerge)·restore 후에는 모드가 풀리므로 그때마다 다시 호출한다.
function activateDragZoom(): void {
  if (!props.zoom || !props.option.xAxis || !props.option.yAxis) return
  chart?.dispatchAction({
    type: 'takeGlobalCursor',
    key: 'dataZoomSelect',
    dataZoomSelectActive: true,
  })
}

// 드래그·휠·slider 어느 쪽으로 바꿔도 dataZoom들은 같은 구간으로 맞춰지므로, 첫 X축 줌의 값을 읽는다.
function emitZoomChange(): void {
  if (!chart || !props.zoom) return
  const { dataZoom, xAxis } = chart.getOption()
  const zoom = (Array.isArray(dataZoom) ? dataZoom : []).find(
    (item) => isRecord(item) && typeof item.startValue === 'number',
  )
  const axis = Array.isArray(xAxis) ? xAxis[0] : undefined
  const count = isRecord(axis) && Array.isArray(axis.data) ? axis.data.length : 0
  if (!isRecord(zoom) || count === 0) return

  const startIndex = Math.max(0, Math.round(Number(zoom.startValue)))
  const endIndex = Math.min(count - 1, Math.round(Number(zoom.endValue)))
  const isFullRange = startIndex <= 0 && endIndex >= count - 1
  emit('zoom-change', isFullRange ? null : { startIndex, endIndex })
}

function resizeChart(): void {
  chart?.resize()
  if (props.zoom && props.option.xAxis && props.option.yAxis) {
    const { grid, legend, dataZoom } = getDisplayOption()
    // 컨테이너만 바뀌면 사용자가 조절한 조회 범위는 유지하고 배치만 갱신한다.
    chart?.setOption({ grid, legend, dataZoom })
  }
}

onActivated(async () => {
  await nextTick()
  resizeChart()
})

onMounted(async () => {
  await nextTick()
  renderChart()

  if (props.autoresize && chartRef.value) {
    resizeObserver = new ResizeObserver(resizeChart)
    resizeObserver.observe(chartRef.value)
  }
})

watch(
  resolvedOption,
  () => {
    chart?.setOption(getDisplayOption(), true)
    activateDragZoom()
    // 옵션을 새로 그리면 확대 구간도 처음으로 돌아간다.
    if (props.zoom) emit('zoom-change', null)
  },
  // { deep: true },
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  chart?.dispose()
})
</script>

<style scoped lang="scss">
.chart {
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}
</style>
