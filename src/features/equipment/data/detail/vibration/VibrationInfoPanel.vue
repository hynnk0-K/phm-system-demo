<template>
  <ContentSection title="측정 정보" class="vibration-info-panel">
    <template #header-left>
      <AppButton
        variant="text"
        size="xs"
        icon
        :width="24"
        aria-label="측정 정보 접기"
        @click="emit('collapse')"
      >
        <Icon name="chevron_left" :size="20" color="var(--color-neutral-gray-500)" />
      </AppButton>
    </template>
    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading || tableLoading"
      :get-row-id="(row) => row.id"
      empty-text="측정 정보가 없습니다."
    >
      <template #header-warning="{ header }">
        <div class="vibration-info-panel__header" :style="{ color: healthStatusColors.alert }">
          {{ header.column.columnDef.header }}
        </div>
      </template>
      <template #header-caution="{ header }">
        <div class="vibration-info-panel__header" :style="{ color: healthStatusColors.warning }">
          {{ header.column.columnDef.header }}
        </div>
      </template>
      <template #cell-alarmLevel="{ row }">
        <AppChip
          v-if="row.original.alarmLevel"
          :variant="normalizeHealthStatus(row.original.alarmLevel)"
          :label="getStatusLabel(row.original.alarmLevel)"
        />
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import type { TrendSpeedResponse, VmTrendResponse } from '@/apis/plcData/vmDataApi'
import { AppButton, AppChip, Icon } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { healthStatusColors, normalizeHealthStatus } from '@/constants/healthStatus'
import { formatDateTimeWithSeconds } from '@/utils/date'
import { formatDecimal } from '@/utils/number'

interface VibrationInfoRow {
  id: number
  measuredAt: string
  warning: string // 경고 기준값(심각 임계값)
  caution: string // 주의 기준값(경고 임계값)
  measured: string
  alarmLevel: string
}

const props = defineProps<{
  // /vm-trend 결과 (진동 타입)
  vibration?: VmTrendResponse
  // /vm-trend-speed 결과 (스칼라 타입)
  scalar?: TrendSpeedResponse
  loading?: boolean
}>()

const emit = defineEmits<{
  // 측정 정보 영역을 접어 진동 데이터 영역을 넓힌다.
  collapse: []
}>()

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')

// 차트와 짝을 이루는 시계열 표다.
// 수집 시각 순서 자체가 데이터의 의미라 다른 컬럼으로 재정렬하면 차트와 어긋난다. 정렬은 지원하지 않는다.
const columns: AppTableColumn<VibrationInfoRow>[] = [
  { accessorKey: 'measuredAt', header: '일시', width: 160, enableSorting: false },
  { accessorKey: 'warning', header: '경고', width: 80, enableSorting: false },
  { accessorKey: 'caution', header: '주의', width: 80, enableSorting: false },
  { accessorKey: 'measured', header: '측정', width: 80, enableSorting: false },
  { accessorKey: 'alarmLevel', header: '알람 상태', width: 100, enableSorting: false },
]

// 측정값과 기준값(경고/주의) 비교로 알람 상태 파생
function deriveAlarmLevel(measured: number, alarm: number, warning: number): string {
  if (measured >= alarm) return 'alert'
  if (measured >= warning) return 'warning'
  return 'normal'
}

// 진동(/vm-trend): 기준값은 측정값과 별도 타임라인으로 오므로, 각 측정 시점 이전의 마지막 값을 쓴다.
// (차트가 계단형으로 그리는 것과 같은 기준)
function vibrationRows(): VibrationInfoRow[] {
  const points = props.vibration?.series?.points ?? []
  const thresholdPoints = props.vibration?.thresholdPoints ?? []
  const thresholds = props.vibration?.series?.thresholds

  // 두 배열 모두 시간 오름차순이라 커서를 앞으로만 밀면서 훑는다.
  let cursor = -1
  return points.map((point, index) => {
    const measuredAt = new Date(point.bucketAt ?? '').getTime()
    while (
      cursor + 1 < thresholdPoints.length &&
      new Date(thresholdPoints[cursor + 1].collectedAt ?? '').getTime() <= measuredAt
    ) {
      cursor += 1
    }

    // 아직 기준값이 수집되기 전 구간(cursor === -1)이면 기간 고정 임계값으로 대체한다.
    const applied = cursor >= 0 ? thresholdPoints[cursor] : undefined
    const alarm = applied?.alertValue ?? thresholds?.alertMin
    const warning = applied?.warningValue ?? thresholds?.warningMin
    const measured = point.avgValue ?? 0

    return {
      id: index + 1,
      measuredAt: formatDateTimeWithSeconds(point.bucketAt ?? ''),
      warning: formatDecimal(alarm),
      caution: formatDecimal(warning),
      measured: formatDecimal(measured),
      alarmLevel:
        alarm != null && warning != null
          ? deriveAlarmLevel(measured, alarm, warning)
          : (point.status ?? 'normal'),
    }
  })
}

// 스칼라(/vm-trend-speed): amp + ha(경고)/hw(주의)
function scalarRows(): VibrationInfoRow[] {
  return (props.scalar?.data ?? []).map((item, index) => ({
    id: index + 1,
    measuredAt: formatDateTimeWithSeconds(item.readingTime ?? ''),
    warning: formatDecimal(item.ha),
    caution: formatDecimal(item.hw),
    measured: formatDecimal(item.amp),
    alarmLevel: deriveAlarmLevel(item.amp ?? 0, item.ha ?? 0, item.hw ?? 0),
  }))
}

const {
  rows,
  total,
  loading: tableLoading,
  page,
  pageSize,
} = useAppTableData<VibrationInfoRow>(
  async ({ page: currentPage, pageSize: currentPageSize }) => {
    const allRows = props.scalar?.data?.length ? scalarRows() : vibrationRows()
    const start = (currentPage - 1) * currentPageSize
    return { data: allRows.slice(start, start + currentPageSize), total: allRows.length }
  },
  { refreshDeps: () => [props.vibration, props.scalar], refreshOnSearch: false },
)
</script>

<style scoped lang="scss">
.vibration-info-panel {
  flex: 1 1 auto;
  min-height: 0;

  &__header {
    min-width: 0;
  }
}
</style>
