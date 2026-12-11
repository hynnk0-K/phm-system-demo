<template>
  <section class="diagnosis-status-table">
    <header class="diagnosis-status-table__header">
      <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">
        {{ title }}
      </Typography>
    </header>

    <div class="diagnosis-status-table__board">
      <table
        class="diagnosis-count-table"
        :style="resizableItem ? { width: `${tableWidth}px`, minWidth: '100%' } : undefined"
      >
        <colgroup>
          <col class="diagnosis-count-table__col--no" />
          <col class="diagnosis-count-table__col--status" />
          <col v-if="categoryLabel" class="diagnosis-count-table__col--category" />
          <col
            class="diagnosis-count-table__col--item"
            :style="resizableItem ? { width: `${itemWidth}px` } : undefined"
          />

          <col
            v-for="n in COUNT_GROUPS.length * COUNT_COLUMNS.length"
            :key="`col-${n}`"
            class="diagnosis-count-table__col--count"
          />
        </colgroup>

        <thead>
          <tr>
            <th class="diagnosis-count-table__th" rowspan="2">
              <Typography as="span" variant="body-md-b" color="var(--color-neutral-black)">
                No
              </Typography>
            </th>
            <th class="diagnosis-count-table__th" rowspan="2">
              <Typography as="span" variant="body-md-b" color="var(--color-neutral-black)">
                {{ t('STATUS_TABLE_STATUS', '상태') }}
              </Typography>
            </th>
            <th v-if="categoryLabel" class="diagnosis-count-table__th" rowspan="2">
              <Typography as="span" variant="body-md-b" color="var(--color-neutral-black)">
                {{ categoryLabel }}
              </Typography>
            </th>
            <th class="diagnosis-count-table__th diagnosis-count-table__th--item" rowspan="2">
              <Typography as="span" variant="body-md-b" color="var(--color-neutral-black)">
                {{ itemLabel }}
              </Typography>
              <span
                v-if="resizableItem"
                class="diagnosis-count-table__resize-handle"
                role="separator"
                tabindex="0"
                aria-orientation="vertical"
                :aria-label="`${itemLabel} 너비 조절`"
                :aria-valuenow="itemWidth"
                :aria-valuemin="96"
                :aria-valuemax="1200"
                @pointerdown.stop.prevent="startResize"
                @pointermove="resizeItem"
                @pointerup="finishResize"
                @pointercancel="finishResize"
                @lostpointercapture="resizeStart = undefined"
                @click.stop
                @keydown.left.prevent="itemWidth = Math.max(96, itemWidth - 16)"
                @keydown.right.prevent="itemWidth = Math.min(1200, itemWidth + 16)"
              />
            </th>
            <th
              v-for="group in COUNT_GROUPS"
              :key="`group-${group.key}`"
              class="diagnosis-count-table__th"
              colspan="5"
            >
              <Typography as="span" variant="body-md-b" color="var(--color-neutral-black)">
                {{ group.label }}
              </Typography>
            </th>
          </tr>
          <tr>
            <template v-for="group in COUNT_GROUPS" :key="`sub-${group.key}`">
              <th
                v-for="col in COUNT_COLUMNS"
                :key="`sub-${group.key}-${col.key}`"
                class="diagnosis-count-table__th"
              >
                <Typography as="span" variant="body-md-b" :color="col.color">
                  {{ col.label }}
                </Typography>
              </th>
            </template>
          </tr>
        </thead>

        <tbody>
          <template v-if="loading">
            <tr v-for="n in 5" :key="`skeleton-${n}`">
              <td
                v-for="c in TOTAL_COLUMN_COUNT"
                :key="`skeleton-${n}-${c}`"
                class="diagnosis-count-table__cell"
              >
                <el-skeleton-item variant="text" />
              </td>
            </tr>
          </template>
          <tr v-else-if="error || rows.length === 0">
            <td
              class="diagnosis-count-table__cell diagnosis-count-table__cell--message"
              :colspan="TOTAL_COLUMN_COUNT"
            >
              <Typography as="span" variant="label-md-r" color="var(--color-neutral-gray-500)">
                {{
                  error
                    ? t('STATUS_TABLE_ERROR', '데이터를 불러오지 못했습니다.')
                    : t('STATUS_TABLE_EMPTY', '데이터가 없습니다.')
                }}
              </Typography>
            </td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row.id"
            class="diagnosis-count-table__row"
            :class="{
              'diagnosis-count-table__row--clickable': rowClickable,
              'diagnosis-count-table__row--selected': selectedRowIds.includes(row.id),
            }"
            @click="emit('select', row)"
          >
            <td class="diagnosis-count-table__cell">
              <Typography as="span" variant="label-md-r" color="var(--color-neutral-black)">
                {{ row.no }}
              </Typography>
            </td>
            <td class="diagnosis-count-table__cell">
              <AppChip :variant="row.status" :label="getStatusLabel(row.status)" />
            </td>
            <td v-if="categoryLabel" class="diagnosis-count-table__cell">
              <Typography as="span" variant="label-md-r" color="var(--color-neutral-black)">
                {{ row.category ?? '' }}
              </Typography>
            </td>
            <td class="diagnosis-count-table__cell diagnosis-count-table__cell--item">
              <Typography as="span" variant="label-md-r" color="var(--color-neutral-black)">
                {{ row.itemName }}
              </Typography>
            </td>
            <template v-for="group in COUNT_GROUPS" :key="`${row.id}-${group.key}`">
              <td
                v-for="col in COUNT_COLUMNS"
                :key="`${row.id}-${group.key}-${col.key}`"
                class="diagnosis-count-table__cell"
                :class="{
                  'diagnosis-count-table__cell--count':
                    countClickable && clickableCountColumns.includes(col.key),
                }"
                @click.stop="emit('count-click', row, group.key, col.key)"
              >
                <Typography as="span" variant="label-lg-m" :color="col.color">
                  {{ row.counts[group.key][col.key] }}
                </Typography>
              </td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts" generic="TRow extends DiagnosisStatusRow">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppChip, Typography } from '@/components/app'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { type HealthStatus, healthStatusColors } from '@/constants/healthStatus'
export interface StatusCounts {
  sum: number
  nor: number
  warn: number
  alert: number
  off: number
}
export type CountGroupKey = 'status' | 'predictive' //상태 | 예지보전
export type CountColumnKey = 'sum' | 'nor' | 'warn' | 'alert' | 'off' // 합계 | 정상 | 주의 | 경고 | off
export interface DiagnosisStatusRow {
  id: number
  no: number
  status: HealthStatus
  itemName: string
  category?: string
  counts: Record<CountGroupKey, StatusCounts>
}
interface CountGroup {
  key: CountGroupKey
  label: string
}
interface CountColumn {
  key: CountColumnKey
  label: string
  color: string
}
const props = withDefaults(
  defineProps<{
    title: string
    itemLabel: string
    resizableItem?: boolean
    categoryLabel?: string
    rows: TRow[]
    loading?: boolean
    error?: boolean
    selectedRowIds?: number[]
    rowClickable?: boolean
    countClickable?: boolean
    clickableCountColumns?: CountColumnKey[]
  }>(),
  {
    loading: false,
    resizableItem: false,
    categoryLabel: '',
    error: false,
    selectedRowIds: () => [],
    rowClickable: false,
    countClickable: false,
    clickableCountColumns: () => ['sum', 'nor', 'warn', 'alert', 'off'],
  },
)
const emit = defineEmits<{
  select: [row: TRow]
  'count-click': [row: TRow, group: CountGroupKey, column: CountColumnKey]
}>()
const { t } = useI18n()
const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const COUNT_GROUPS: CountGroup[] = [
  { key: 'status', label: '상태' },
  { key: 'predictive', label: '예지보전' },
]

const COUNT_COLUMNS: CountColumn[] = [
  { key: 'sum', label: '합계', color: 'var(--color-neutral-gray-900)' },
  { key: 'nor', label: 'NOR', color: healthStatusColors.normal },
  { key: 'warn', label: 'WARN', color: healthStatusColors.warning },
  { key: 'alert', label: 'ALERT', color: healthStatusColors.alert },
  { key: 'off', label: 'OFF', color: healthStatusColors.offline },
]

// No + 상태 + 항목 + (그룹 수 × 컬럼 수) — 로딩/빈 상태 셀 colspan에 사용
const TOTAL_COLUMN_COUNT = computed(
  () => 3 + (props.categoryLabel ? 1 : 0) + COUNT_GROUPS.length * COUNT_COLUMNS.length,
)

const itemWidth = ref(96)
const resizeStart = ref<{ x: number; width: number }>()
const tableWidth = computed(() => 40 + 72 + (props.categoryLabel ? 72 : 0) + 480 + itemWidth.value)

function startResize(event: PointerEvent): void {
  if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
  resizeStart.value = { x: event.clientX, width: itemWidth.value }
  event.currentTarget.setPointerCapture(event.pointerId)
}

function resizeItem(event: PointerEvent): void {
  if (!resizeStart.value) return
  itemWidth.value = Math.min(
    1200,
    Math.max(96, resizeStart.value.width + event.clientX - resizeStart.value.x),
  )
}

function finishResize(event: PointerEvent): void {
  resizeStart.value = undefined
  if (
    event.currentTarget instanceof HTMLElement &&
    event.currentTarget.hasPointerCapture(event.pointerId)
  ) {
    event.currentTarget.releasePointerCapture(event.pointerId)
  }
}
</script>

<style scoped lang="scss">
.diagnosis-status-table {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;

  &__header {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    height: 34px;
    padding-bottom: 16px;
  }

  &__board {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    background: var(--color-neutral-white);
  }
}

.diagnosis-count-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0;

  &__col {
    &--no {
      width: 40px;
    }

    &--status {
      width: 72px;
    }

    &--category {
      width: 72px;
    }

    &--count {
      width: 48px;
    }
  }

  &__th,
  &__cell {
    box-sizing: border-box;
    padding: 6px 4px;
    text-align: center;
    border-right: 1px solid var(--color-border);
    border-bottom: 1px solid var(--color-border);
  }

  th:last-child,
  td:last-child {
    border-right: 0;
  }

  thead {
    position: sticky;
    top: 0;
    z-index: 1;
  }

  // 2행 헤더: 각 행 30px 고정 → 헤더 총 60px
  &__th {
    height: 30px;
    padding-block: 0;
    background: var(--color-secondary-navy-300);
  }

  &__th--item {
    position: relative;
    padding-left: 8px;
    text-align: left;
  }

  &__resize-handle {
    position: absolute;
    top: 0;
    right: -3px;
    z-index: 2;
    width: 8px;
    height: 100%;
    cursor: col-resize;
    touch-action: none;
    user-select: none;

    &:focus-visible {
      background: var(--color-primary-100);
      outline: 1px solid var(--color-primary-500);
    }
  }

  &__cell {
    height: 32px;
    // 세로 패딩 제거로 행 높이를 32px로 고정 (가로 패딩은 유지)
    padding-block: 0;
    background: var(--color-neutral-white);

    &--item {
      padding-left: 8px;
      overflow: hidden;
      text-align: left;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    // 카운트 셀은 클릭 가능. 밑줄은 마우스 오버 시에만 표시.
    &--count {
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }

    // 로딩/빈 상태 안내 셀
    &--message {
      height: 120px;
    }
  }

  &__row {
    &--clickable {
      cursor: pointer;
    }

    &--clickable:hover .diagnosis-count-table__cell {
      background: var(--color-neutral-gray-120);
    }

    &--selected .diagnosis-count-table__cell {
      background: var(--color-primary-100);
    }
  }
}
</style>
