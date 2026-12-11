<template>
  <section class="comparison-table-panel">
    <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">통계 비교</Typography>

    <DataTable
      class="comparison-table-panel__table"
      :columns="comparisonColumns"
      :data="comparisonRows"
      :total="comparisonRows.length"
      :page="1"
      :page-size="comparisonRows.length"
      hide-footer
    >
      <template #cell-label="{ row }">
        <Typography
          as="span"
          variant="label-md-r"
          :color="ROW_LABEL_COLORS[(row.original as ComparisonRow).id]"
        >
          {{ (row.original as ComparisonRow).label }}
        </Typography>
      </template>

      <template v-for="metric in VALUE_METRICS" :key="metric.key" #[`cell-${metric.key}`]="{ row }">
        <Typography
          as="span"
          variant="label-md-r"
          :color="resolveCellColor(row.original as ComparisonRow, metric.key)"
        >
          {{ (row.original as ComparisonRow)[metric.key] }}
        </Typography>
      </template>
    </DataTable>
  </section>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'
import { DataTable, type DataTableColumn } from '@/components/data-table'

type ComparisonRowId = 'diff' | 'current' | 'past'
type ComparisonValueKey =
  | 'mean'
  | 'variance'
  | 'std'
  | 'median'
  | 'mode'
  | 'kurtosis'
  | 'skewness'
  | 'max'
  | 'latest'

interface ComparisonRow extends Record<ComparisonValueKey, string> {
  id: ComparisonRowId
  label: string
}

const VALUE_METRICS: { key: ComparisonValueKey; label: string; width: number }[] = [
  { key: 'mean', label: '평균', width: 124 },
  { key: 'variance', label: '분산', width: 124 },
  { key: 'std', label: '표준편차', width: 124 },
  { key: 'median', label: '중앙값', width: 124 },
  { key: 'mode', label: '최빈값', width: 124 },
  { key: 'kurtosis', label: '첨도', width: 124 },
  { key: 'skewness', label: '왜도', width: 124 },
  { key: 'max', label: '최대값', width: 100 },
  { key: 'latest', label: '최근값', width: 100 },
]

const comparisonColumns: DataTableColumn<ComparisonRow>[] = [
  { id: 'label', accessorKey: 'label', header: '항목', width: 120 },
  ...VALUE_METRICS.map<DataTableColumn<ComparisonRow>>((metric) => ({
    id: metric.key,
    accessorKey: metric.key,
    header: metric.label,
    width: metric.width,
  })),
]

const comparisonRows: ComparisonRow[] = [
  {
    id: 'diff',
    label: '차이',
    mean: '+6.12',
    variance: '+4.2',
    std: '+0.19',
    median: '+5.86',
    mode: '-18.5',
    kurtosis: '+0.0587',
    skewness: '+0.0049',
    max: '+7.09',
    latest: '+5.1',
  },
  {
    id: 'current',
    label: '현재',
    mean: '69.19',
    variance: '117.58',
    std: '10.84',
    median: '68.94',
    mode: '56.9',
    kurtosis: '-1.357',
    skewness: '-0.0063',
    max: '8.3',
    latest: '8.3',
  },
  {
    id: 'past',
    label: '과거',
    mean: '63.07',
    variance: '113.38',
    std: '10.65',
    median: '63.08',
    mode: '75.4',
    kurtosis: '-1.4157',
    skewness: '-0.0112',
    max: '15.1',
    latest: '15.1',
  },
]

const ROW_LABEL_COLORS: Record<ComparisonRowId, string> = {
  diff: 'var(--color-primary-500)',
  current: 'var(--color-secondary-navy-900)',
  past: 'var(--color-system-warning-500)',
}

function resolveCellColor(row: ComparisonRow, key: ComparisonValueKey): string {
  if (row.id === 'diff' && key === 'mode') {
    return 'var(--color-system-red-500)'
  }
  return row.id === 'past' ? 'var(--color-neutral-gray-500)' : 'var(--color-neutral-black)'
}
</script>

<style scoped lang="scss">
.comparison-table-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex-shrink: 0;
  min-width: 0;
  padding-top: 16px;

  &__table {
    flex: 0 0 auto;
  }
}
</style>
