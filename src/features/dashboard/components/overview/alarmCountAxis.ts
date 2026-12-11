// 금일 발생 총 알람건 비교의 막대/꺾은선 차트가 함께 쓰는 y축(건수) 설정.
// ECharts 자동 눈금은 차트 높이·값에 따라 칸 수가 달라져 두 차트의 y축 간격이 어긋나므로,
// 눈금 칸 수를 고정하고 간격을 1·2·5 × 10ⁿ 단위로 직접 정한다.

const SPLIT_COUNT = 4

const AXIS_FONT_FAMILY = 'Inter, Pretendard, sans-serif'

// 두 차트의 위/아래 여백. 꺾은선은 아래에 시간(x축) 글자가 있으므로 막대도 같은 값을 써서 그리는 높이를 맞춘다.
export const ALARM_CHART_GRID_TOP = 20
export const ALARM_CHART_GRID_BOTTOM = 18

// 간격 후보 (× 10ⁿ). 1·2·5만 쓰면 위쪽 빈 공간이 커져서(예: 최댓값 41 → 80) 촘촘하게 둔다.
const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]

// 최댓값을 SPLIT_COUNT 칸에 담을 수 있는 가장 작은 정수 간격
function getNiceInterval(maxValue: number): number {
  const rawInterval = Math.max(maxValue / SPLIT_COUNT, 1)
  const magnitude = 10 ** Math.floor(Math.log10(rawInterval))
  const interval = NICE_STEPS.map((step) => step * magnitude).find(
    (candidate) => Number.isInteger(candidate) && candidate >= rawInterval,
  )
  return interval ?? 10 * magnitude
}

// 건수 y축. 0부터 SPLIT_COUNT칸, 간격은 최댓값으로 정한다.
export function createAlarmCountYAxis(maxValue: number) {
  const interval = getNiceInterval(maxValue)

  return {
    type: 'value',
    min: 0,
    max: interval * SPLIT_COUNT,
    interval,
    splitLine: { show: false },
    axisLine: {
      show: true,
      lineStyle: { color: '#dfdfdf' },
    },
    axisLabel: {
      color: '#555555',
      fontFamily: AXIS_FONT_FAMILY,
      fontSize: 10,
    },
  }
}
