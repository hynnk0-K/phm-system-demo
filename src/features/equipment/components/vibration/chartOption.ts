import type {
  TrendSpeedResponse,
  VmThresholdPointResponse,
  VmTrendResponse,
} from '@/apis/plcData/vmDataApi'
import type { ChartOption } from '@/components/common/chart'
import { formatDecimal } from '@/utils/number'

// ECharts axis tooltip formatter 파라미터(필요한 필드만)
interface AxisTooltipParam {
  axisValueLabel?: string
  seriesName?: string
  marker?: string
  value: number | string | (number | string)[]
}

type TimePoint = [number, number]

// 범례에 이름이 노출되는 시리즈.
interface TrendSeries {
  name: string
  [key: string]: unknown
}

const COLOR = {
  data: '#1c63cd',
  alert: '#dc362e',
  warning: '#f6b11b',
  spectrum: '#09c26a',
} as const

// 진동 트렌드 차트의 스펙트럼 마커 시리즈 이름. 클릭 판별에 쓰므로 화면과 공유한다.
export const SPECTRUM_SERIES_NAME = 'Spectrum'

/**
 * 진동/스칼라 트렌드 차트가 공유하는 기본 옵션.
 * 축·범례·툴팁 구성은 같고 series만 다르다.
 */
function baseTrendOption(series: TrendSeries[]): ChartOption {
  return {
    animation: false,
    grid: { top: 24, right: 24, bottom: 36, left: 20, containLabel: true },
    // dataZoom·toolbox feature는 <Chart zoom>이 주입한다. 여기선 toolbox 위치만 지정.
    toolbox: { top: -10, right: 24, itemSize: 13, itemGap: 8 },
    legend: {
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      itemWidth: 14,
      itemHeight: 8,
      itemGap: 6,
      textStyle: { fontSize: 10, color: '#333333' },
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params: AxisTooltipParam[] | AxisTooltipParam) => {
        const items = Array.isArray(params) ? params : [params]
        if (!items.length) return ''
        const rows = items.map((item) => {
          const raw = Array.isArray(item.value) ? item.value[1] : item.value
          return `${item.marker ?? ''} ${item.seriesName}: ${formatDecimal(Number(raw))}`
        })
        return [items[0].axisValueLabel ?? '', ...rows].join('<br/>')
      },
    },
    xAxis: {
      type: 'time',
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfdfdf' } },
      axisLabel: { color: '#949494', fontSize: 10, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#949494', fontSize: 10 },
      splitLine: { lineStyle: { color: '#efefef' } },
    },
    series,
  }
}

// 측정값 라인 — 계단형(step) + 마커
function measuredSeries(name: string, data: TimePoint[]): TrendSeries {
  return {
    name,
    type: 'line',
    step: 'end',
    showSymbol: true,
    symbolSize: 4,
    data,
    lineStyle: { color: COLOR.data, width: 1.5 },
    itemStyle: { color: COLOR.data },
  }
}

// 기준값은 다음 수집 시점까지 그대로 유지되므로 계단형으로 그린다.
function thresholdSeries(name: string, data: TimePoint[], color: string): TrendSeries {
  return {
    name,
    type: 'line',
    step: 'end',
    showSymbol: false,
    data,
    lineStyle: { color, width: 1.5 },
    itemStyle: { color },
  }
}

/**
 * 진동(VM) 트렌드 차트.
 * F5Amp 라인 + 기준선 2개 + 스펙트럼 마커로 구성한다.
 * (F1~F4 밴드와 BIAS/GAP은 백엔드 내재화 범위에서 제외되어 더 이상 그리지 않는다)
 */
export function toVmTrendChartOption(trend: VmTrendResponse | undefined): ChartOption {
  const points = trend?.series?.points ?? []
  const thresholds = trend?.series?.thresholds
  const thresholdPoints = trend?.thresholdPoints ?? []
  const markers = trend?.spectrumMarkers ?? []

  const measured: TimePoint[] = points.map((point) => [
    new Date(point.bucketAt ?? '').getTime(),
    point.avgValue ?? 0,
  ])

  // 기준선은 시점별 수집값(계단형)이 기본이고, 아직 수집 전이면 기간 고정 임계값으로 가로선을 그린다.
  const flatLine = (value: number | undefined): TimePoint[] => {
    if (value == null || !measured.length) return []
    // X축을 확대해도 해당 구간의 고정 기준선이 남도록 측정 시점에 맞춘다.
    return measured.map(([time]) => [time, value])
  }
  const collectedLine = (
    pick: (point: VmThresholdPointResponse) => number | undefined,
  ): TimePoint[] =>
    thresholdPoints.reduce<TimePoint[]>((acc, point) => {
      const value = pick(point)
      if (value != null) acc.push([new Date(point.collectedAt ?? '').getTime(), value])
      return acc
    }, [])

  const alertLine = thresholdPoints.length
    ? collectedLine((point) => point.alertValue)
    : flatLine(thresholds?.alertMin)
  const warningLine = thresholdPoints.length
    ? collectedLine((point) => point.warningValue)
    : flatLine(thresholds?.warningMin)

  // 스펙트럼 마커는 측정값과 겹치지 않도록 심각 기준선 위에 한 줄로 늘어놓는다.
  const highest = [...measured, ...alertLine].reduce((max, [, value]) => Math.max(max, value), 0)
  const spectrumData = markers.map((marker) => ({
    value: [new Date(marker.measDate ?? '').getTime(), highest + 1],
    idMeasurement: marker.idMeasurement,
  }))

  return baseTrendOption([
    measuredSeries('mm/s rms', measured),
    {
      name: SPECTRUM_SERIES_NAME,
      type: 'scatter',
      symbolSize: 7,
      data: spectrumData,
      itemStyle: { color: COLOR.spectrum },
    },
    thresholdSeries('Overall Alert', alertLine, COLOR.alert),
    thresholdSeries('Overall Warning', warningLine, COLOR.warning),
  ])
}

/**
 * 스칼라(속도/부하/온도) 트렌드 차트 — /vm-trend-speed 응답 기준.
 * 기준선(ha/hw)이 측정 시점마다 함께 오므로 진동과 달리 그대로 시점별 라인으로 그린다.
 */
export function toScalarTrendChartOption(trend: TrendSpeedResponse | undefined): ChartOption {
  const items = trend?.data ?? []
  const pick = (get: (item: (typeof items)[number]) => number | undefined): TimePoint[] =>
    items.map((item) => [new Date(item.readingTime ?? '').getTime(), get(item) ?? 0])

  return baseTrendOption([
    measuredSeries(
      'Data',
      pick((item) => item.amp),
    ),
    thresholdSeries(
      'Alert',
      pick((item) => item.ha),
      COLOR.alert,
    ),
    thresholdSeries(
      'Warning',
      pick((item) => item.hw),
      COLOR.warning,
    ),
  ])
}
