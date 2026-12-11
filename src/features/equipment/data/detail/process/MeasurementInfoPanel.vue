<template>
  <ContentSection title="측정 정보" class="measurement-info-panel">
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
    <template #header-right>
      <div class="measurement-info-panel__bucket">
        <Typography
          variant="label-sm-b"
          color="var(--color-neutral-gray-600)"
          line-height="12px"
          nowrap
        >
          평균
        </Typography>
        <AppButtonGroup
          :model-value="bucket"
          :items="DATA_BUCKET_ITEMS"
          size="sm"
          full-width
          @update:model-value="(value) => emit('update:bucket', value)"
        />
      </div>
    </template>
    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading || tableLoading"
      :error="error"
      :get-row-id="(row) => row.id"
      empty-text="측정 정보가 없습니다."
    >
      <template #header-warning="{ header }">
        <div class="measurement-info-panel__header" :style="{ color: healthStatusColors.alert }">
          {{ header.column.columnDef.header }}
        </div>
      </template>
      <template #header-caution="{ header }">
        <div class="measurement-info-panel__header" :style="{ color: healthStatusColors.warning }">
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
import type { PlcSeriesResponse } from '@/apis/plcData/plcDataApi'
import { AppButton, AppButtonGroup, AppChip, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { DATA_BUCKET_ITEMS, type DataBucket } from '@/constants/dataBucket'
import { healthStatusColors, normalizeHealthStatus } from '@/constants/healthStatus'
import { formatDateTimeWithSeconds } from '@/utils/date'
import { formatDecimal } from '@/utils/number'

import type { MeasurementInfoRow } from '../../types'

const props = defineProps<{
  series?: PlcSeriesResponse
  bucket: DataBucket
  loading?: boolean
}>()

const emit = defineEmits<{
  'update:bucket': [value: DataBucket]
  // 측정 정보 영역을 접어 상태 데이터 영역을 넓힌다.
  collapse: []
}>()

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')

// 차트와 짝을 이루는 시계열 표(PlcSeriesResponse)다.
// 수집 시각 순서 자체가 데이터의 의미라 다른 컬럼으로 재정렬하면 차트와 어긋난다. 정렬은 지원하지 않는다.
const columns: AppTableColumn<MeasurementInfoRow>[] = [
  { accessorKey: 'measuredAt', header: '일시', width: 128, enableSorting: false },
  { accessorKey: 'warning', header: '경고', width: 80, enableSorting: false },
  { accessorKey: 'caution', header: '주의', width: 80, enableSorting: false },
  { accessorKey: 'measured', header: '측정', width: 80, enableSorting: false },
  { accessorKey: 'alarmLevel', header: '알람 레벨', width: 100, enableSorting: false },
]

const {
  rows,
  total,
  loading: tableLoading,
  error,
  page,
  pageSize,
} = useAppTableData<MeasurementInfoRow>(
  async ({ page: currentPage, pageSize: currentPageSize }) => {
    const allRows = props.series ? mapSeriesToRows(props.series) : []
    const start = (currentPage - 1) * currentPageSize
    return { data: allRows.slice(start, start + currentPageSize), total: allRows.length }
  },
  { refreshDeps: () => [props.series], refreshOnSearch: false },
)

function mapSeriesToRows(series: PlcSeriesResponse): MeasurementInfoRow[] {
  const warning = formatDecimal(series.thresholds?.alertMin)
  const caution = formatDecimal(series.thresholds?.warningMin)

  return (series.points ?? []).map((point, index) => ({
    id: index + 1,
    measuredAt: formatDateTimeWithSeconds(point.bucketAt),
    warning,
    caution,
    measured: formatDecimal(point.avgValue),
    alarmLevel: point.status ?? '',
  }))
}
</script>

<style scoped lang="scss">
.measurement-info-panel {
  flex: 1 1 auto;
  min-height: 0;

  &__bucket {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 16px;
    width: 370px;
    height: 32px;
    padding-left: 16px;
  }

  &__header {
    min-width: 0;
  }
}
</style>
