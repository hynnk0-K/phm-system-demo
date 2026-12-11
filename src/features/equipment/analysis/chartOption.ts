import type { PlcCandlePointResponse, PlcSeriesPointResponse } from '@/apis/plcData/plcDataApi'
import type { ChartOption } from '@/components/common/chart'
import { formatDateTime } from '@/utils/date'
import { formatDecimal } from '@/utils/number'

// 줌·저장 아이콘. 플롯 영역과 겹치지 않게 컨테이너 맨 위에 붙인다.
const TOOLBOX = { top: -10, right: 8, itemSize: 12, itemGap: 8 }

// 양봉(상승) / 음봉(하락). 캔버스에 그려지므로 CSS 변수 대신 실제 색상값을 쓴다.
const CANDLE_UP_COLOR = '#dc362e'
const CANDLE_DOWN_COLOR = '#1c63cd'

/** 라인 차트에 그릴 시리즈 하나 */
export interface SeriesLineInput {
  name: string
  color: string
  points: PlcSeriesPointResponse[]
}

// 시계열 라인 차트. 겹쳐보기면 시리즈가 여러 개 들어온다.
export function toSeriesLineOption(series: SeriesLineInput[]): ChartOption {
  // x축은 시리즈마다 포인트 수가 다를 수 있어 가장 촘촘한 축을 기준으로 잡는다.
  const axisPoints = series.reduce<PlcSeriesPointResponse[]>(
    (longest, item) => (item.points.length > longest.length ? item.points : longest),
    [],
  )

  // 범례는 x축 라벨 아래에 놓이므로, 범례가 나올 때만 하단 여백을 더 준다.
  const hasLegend = series.length > 1

  return {
    animation: false,
    // 위는 툴박스(줌·저장 아이콘) 자리를 비워둔다. 범례가 있으면 아래도 더 비운다.
    grid: { top: 40, right: 24, bottom: hasLegend ? 52 : 24, left: 48 },
    toolbox: TOOLBOX,
    tooltip: {
      trigger: 'axis',
      valueFormatter: (value: number | string) => formatDecimal(Number(value)),
    },
    // 겹쳐보기일 때만 노출한다. 시리즈 클릭 on/off 도 범례가 담당한다.
    legend: {
      show: hasLegend,
      bottom: 0,
      left: 'center',
      itemHeight: 8,
      itemWidth: 12,
      icon: 'roundRect',
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: axisPoints.map((point) => formatDateTime(point.bucketAt)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfdfdf' } },
      axisLabel: { color: '#949494', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#949494', fontSize: 10 },
      splitLine: { lineStyle: { color: '#efefef' } },
    },
    series: series.map((item) => ({
      name: item.name,
      type: 'line',
      data: item.points.map((point) => point.avgValue ?? null),
      symbol: 'none',
      smooth: true,
      lineStyle: { color: item.color, width: 1.5 },
      itemStyle: { color: item.color },
    })),
  }
}

/** 설비축 막대차트 막대 하나. 높이는 기간 합산값(summary.sumValue), x축 그룹은 설비다. */
export interface EquipmentBarInput {
  equipmentName: string
  sensorName: string
  unitCode?: string
  // 데이터가 없으면(dataCount=0) null → 막대 높이 0.
  value?: number
  color: string
}

// 설비축 막대차트. x축=설비 그룹, 막대=센서(시리즈). 막대 위 숫자·글자는 두지 않고 값은 tooltip으로 본다.
// 센서를 시리즈로 두면 같은 설비의 센서들이 한 그룹으로 묶여 나란히 선다.
export function toEquipmentBarOption(bars: EquipmentBarInput[]): ChartOption {
  // x축 그룹(설비) 순서. 응답이 equipmentId 오름차순이라 등장 순서를 그대로 쓴다.
  const equipmentNames: string[] = []
  bars.forEach((bar) => {
    if (!equipmentNames.includes(bar.equipmentName)) equipmentNames.push(bar.equipmentName)
  })

  return {
    animation: false,
    // 위는 툴박스 자리, 아래는 x축 설비명과 범례 자리를 비운다.
    grid: { top: 28, right: 24, bottom: 52, left: 48 },
    toolbox: TOOLBOX,
    // 범례(센서)를 누르면 그 센서 막대만 보인다. 동작은 공통 Chart에서 처리한다.
    legend: {
      bottom: 0,
      left: 'center',
      type: 'scroll',
      itemHeight: 8,
      itemWidth: 12,
      icon: 'roundRect',
      textStyle: { fontSize: 11 },
    },
    // item 트리거: hover한 막대 값만 보여준다. (axis면 값 없는 다른 센서 시리즈까지 NaN으로 나온다)
    tooltip: {
      trigger: 'item',
      valueFormatter: (value: number | string) => formatDecimal(Number(value)),
    },
    xAxis: {
      type: 'category',
      data: equipmentNames,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfdfdf' } },
      axisLabel: { color: '#000000', fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      scale: false,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { show: false },
      splitLine: { show: false },
    },
    // 센서 1개 = 시리즈 1개. 자기 설비 칸에만 값이 있고 나머지는 null(막대 없음).
    series: bars.map((bar) => ({
      name: bar.sensorName,
      type: 'bar',
      barMaxWidth: 58,
      // 그룹 내 막대 간격을 좁히고 카테고리 폭을 넓혀 막대를 가운데로 모은다.
      barGap: '20%',
      barCategoryGap: '50%',
      itemStyle: { color: bar.color },
      // 자기 설비 칸에만 값이 있고 나머지는 null(막대 없음).
      data: equipmentNames.map((name) => (name === bar.equipmentName ? (bar.value ?? 0) : null)),
    })),
  }
}

// 데이터 1개(센서 1개)의 캔들차트. 양봉(close >= open)은 빨강, 음봉은 파랑.
export function toCandleChartOption(candles: PlcCandlePointResponse[], name: string): ChartOption {
  return {
    animation: false,
    // 위는 툴박스(줌·저장 아이콘), 아래는 x축 라벨 자리를 비워둔다.
    grid: { top: 40, right: 24, bottom: 36, left: 48 },
    toolbox: TOOLBOX,
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    xAxis: {
      type: 'category',
      data: candles.map((candle) => formatDateTime(candle.bucketAt)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfdfdf' } },
      axisLabel: { color: '#949494', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#949494', fontSize: 10 },
      splitLine: { lineStyle: { color: '#efefef' } },
    },
    series: [
      {
        name,
        type: 'candlestick',
        // ECharts 캔들 데이터 순서: [시가, 종가, 저가, 고가]
        data: candles.map((candle) => [candle.open, candle.close, candle.low, candle.high]),
        itemStyle: {
          color: CANDLE_UP_COLOR,
          color0: CANDLE_DOWN_COLOR,
          borderColor: CANDLE_UP_COLOR,
          borderColor0: CANDLE_DOWN_COLOR,
        },
      },
    ],
  }
}
