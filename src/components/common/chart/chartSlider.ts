import type {
  DataZoomComponentOption,
  GridComponentOption,
  LegendComponentOption,
} from 'echarts/components'
import type { EChartsCoreOption } from 'echarts/core'

const SLIDER_SPACE = 48

// 백분율 여백도 유지하면서 슬라이더가 사용할 공간을 확보한다.
function reserveSpace(value: number | string | undefined, size: number, fallback: number): number {
  if (typeof value === 'number') return value + SLIDER_SPACE
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value)
    if (Number.isFinite(parsed)) {
      return (value.endsWith('%') ? (parsed * size) / 100 : parsed) + SLIDER_SPACE
    }
  }
  return fallback + SLIDER_SPACE
}

export function withChartSliders(option: EChartsCoreOption, height: number): EChartsCoreOption {
  // 원형/3D 차트처럼 직교 좌표축이 없는 차트에는 적용하지 않는다.
  if (!option.xAxis || !option.yAxis) return option

  const grids: GridComponentOption[] = Array.isArray(option.grid)
    ? option.grid
    : [option.grid ?? {}]
  const legends: LegendComponentOption[] = Array.isArray(option.legend)
    ? option.legend
    : option.legend
      ? [option.legend]
      : []
  const existingZoom: DataZoomComponentOption[] = Array.isArray(option.dataZoom)
    ? option.dataZoom
    : option.dataZoom
      ? [option.dataZoom]
      : []
  const xAxisIndex = Array.isArray(option.xAxis) ? option.xAxis.map((_, index) => index) : [0]

  return {
    ...option,
    grid: grids.map((grid) => ({
      ...grid,
      bottom: reserveSpace(grid.bottom, height, 40),
    })),
    legend: legends.map((legend) => ({
      ...legend,
      ...(legend.bottom !== undefined ? { bottom: reserveSpace(legend.bottom, height, 0) } : {}),
    })),
    dataZoom: [
      // X축 구간 밖 데이터를 제외하여 Y축도 현재 보이는 값에 맞춰 계산한다.
      ...existingZoom.map(
        (zoom): DataZoomComponentOption => ({ ...zoom, filterMode: 'weakFilter' }),
      ),
      {
        id: 'common-x-slider',
        type: 'slider',
        xAxisIndex,
        filterMode: 'weakFilter',
        bottom: 6,
        height: 28,
        left: grids[0]?.left ?? 48,
        right: grids[0]?.right ?? 24,
      },
    ],
  }
}
