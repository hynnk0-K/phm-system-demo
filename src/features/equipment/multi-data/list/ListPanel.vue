<template>
  <ContentSection title="설비 데이터 목록" class="list-panel">
    <AppTable
      :columns="columns"
      :data="renderedRows"
      :total="rows.length"
      :loading="loading"
      :checked-row-ids="checkedKeys"
      :selected-row-ids="checkedKeys"
      :get-row-id="(row) => row.key"
      :get-row-selection-label="(row) => rowLabel(row)"
      :is-row-selectable="(row) => row.kind === 'sensor'"
      :empty-text="
        searched ? '조회된 설비 데이터가 없습니다.' : '조회 조건을 선택한 뒤 조회해 주세요.'
      "
      selectable
      hide-select-all
      hide-footer
      fit-width
      row-clickable
      @update:checked-row-ids="applyChecked"
      @row-click="handleRowClick"
    >
      <template #cell-name="{ row }">
        <div class="list-panel__name" :class="`list-panel__name--${row.original.kind}`">
          <button
            v-if="row.original.kind !== 'sensor'"
            class="list-panel__toggle"
            type="button"
            :aria-label="isExpanded(row.original.key) ? '접기' : '펼치기'"
            :aria-expanded="isExpanded(row.original.key)"
            @click.stop="toggleExpand(row.original.key)"
          >
            <Icon
              :name="isExpanded(row.original.key) ? 'keyboard_arrow_down' : 'keyboard_arrow_up'"
              :size="16"
              color="var(--color-neutral-gray-700)"
            />
          </button>

          <Typography class="list-panel__label" variant="body-sm-r" line-height="16px">
            {{ rowLabel(row.original) }}
          </Typography>

          <AppBadge
            v-if="row.original.kind === 'diagType'"
            variant="info"
            :label="`설비 ${row.original.diagType.equipmentCount}개`"
          />
          <AppBadge
            v-else-if="row.original.kind === 'equipment'"
            variant="offline"
            :label="`${row.original.equipment.tagCount}건`"
          />
        </div>
      </template>

      <template #cell-alarmLevel="{ row }">
        <AppChip
          v-if="rowStatus(row.original)"
          :variant="normalizeHealthStatus(rowStatus(row.original))"
          :label="getStatusLabel(rowStatus(row.original))"
        />
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'

import { AppBadge, AppChip, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { resetSignalKey, searchSignalKey } from '@/composables/useSearchFilter'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { toast } from '@/utils/toast'

import { MAX_SELECTION, TREE_FILTER_KEYS } from '../constants'
import type { MultiDataFilterKey, MultiDataSelection } from '../types'
import { type MultiDataTreeRow, useMultiDataTree } from './useMultiDataTree'

const props = defineProps<{
  appliedFilters: Record<MultiDataFilterKey, string>
}>()

const emit = defineEmits<{
  // 체크한 순서를 그대로 넘긴다. (설비 이미지가 "가장 최근 체크한 설비" 기준이라 순서가 의미를 가진다)
  change: [selections: MultiDataSelection[]]
}>()

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')

// rows: 전체 행(펼침 상태 반영), renderedRows: 지금까지 그린 행(첫 화면부터 한가할 때 이어 붙임)
const { rows, renderedRows, loading, selectionByRowKey, load, clear, toggleExpand, isExpanded } =
  useMultiDataTree({
    appliedFilters: () => props.appliedFilters,
  })

// 트리 행은 종류가 섞여 있어 센서 ID 대신 행 키로 체크 상태를 관리한다.
const checkedKeys = ref<string[]>([])
// 한 번이라도 조회했는지. 비어 있을 때 안내 문구를 구분하기 위해 둔다.
const searched = ref(false)

const columns: AppTableColumn<MultiDataTreeRow>[] = [
  { id: 'name', header: '목록', enableSorting: false },
  // 폭은 가장 긴 상태 라벨('초기화') 칩이 잘리지 않는 값이다. (피그마 64px는 2글자 기준)
  { id: 'alarmLevel', header: '알람레벨', width: 80, enableSorting: false },
]

// 직전 조회에 쓴 목록 조건. 기간만 바꾼 조회를 가려내기 위해 들고 있는다.
let loadedTreeKey: string | null = null

// 트리 조회에 실제로 쓰이는 조건만 모은다. 기간은 차트에만 영향을 주므로 뺀다.
function treeFilterKey(): string {
  return TREE_FILTER_KEYS.map((key) => props.appliedFilters[key]).join('|')
}

const searchSignal = inject(searchSignalKey, null)
if (searchSignal) {
  watch(searchSignal, async () => {
    searched.value = true

    // 기간만 바뀐 조회면 같은 목록을 다시 받는 셈이라, 목록도 체크도 그대로 둔다.
    // (체크가 유지되므로 차트는 새 기간으로만 갱신된다)
    const treeKey = treeFilterKey()
    if (loadedTreeKey === treeKey) return

    loadedTreeKey = treeKey
    checkedKeys.value = []
    await load()
  })
}

// 초기화는 조건을 비우는 동작이라 목록도 비운다.
const resetSignal = inject(resetSignalKey, null)
if (resetSignal) {
  watch(resetSignal, () => {
    loadedTreeKey = null
    checkedKeys.value = []
    searched.value = false
    clear()
  })
}

// 접힌 노드의 체크도 유지되어야 하므로 보이는 행(rows)이 아니라 전체 맵에서 찾는다.
// 체크가 비어 있으면 맵을 읽지 않으므로, 조회 직후에는 전체 태그 맵을 만들지 않는다.
const selections = computed<MultiDataSelection[]>(() =>
  checkedKeys.value.flatMap((key) => {
    const item = selectionByRowKey.value.get(key)
    return item ? [item] : []
  }),
)

watch(selections, (value) => emit('change', value))

// 표는 체크 상한을 모르므로 초과분은 여기서 되돌린다. (추가 체크만 막고 해제는 그대로 반영)
function applyChecked(nextKeys: (string | number)[]): void {
  if (nextKeys.length > MAX_SELECTION) {
    toast.warning(`데이터는 최대 ${MAX_SELECTION}개까지 선택할 수 있습니다.`)
    return
  }

  checkedKeys.value = nextKeys.map(String)
}

// 체크박스를 정확히 누르지 않아도 되도록 행 클릭으로도 같은 동작을 한다.
// 데이터 행은 체크 토글, 그룹 행(진단타입·설비)은 펼침 토글.
function handleRowClick(row: MultiDataTreeRow): void {
  if (row.kind !== 'sensor') {
    toggleExpand(row.key)
    return
  }

  applyChecked(
    checkedKeys.value.includes(row.key)
      ? checkedKeys.value.filter((key) => key !== row.key)
      : [...checkedKeys.value, row.key],
  )
}

function rowLabel(row: MultiDataTreeRow): string {
  if (row.kind === 'diagType') return row.diagType.diagTypeName
  if (row.kind === 'equipment') return row.equipment.equipmentName

  return row.sensor.sensorName
}

// 진단타입 행은 알람레벨을 표시하지 않는다. (설비/데이터 단위 상태만 의미가 있다)
function rowStatus(row: MultiDataTreeRow): string {
  if (row.kind === 'equipment') return row.equipment.status
  if (row.kind === 'sensor') return row.sensor.status

  return ''
}
</script>

<style scoped lang="scss">
.list-panel {
  // 높이는 콘텐츠 영역을 그대로 채우고, 넘치는 행은 표 안에서 스크롤한다. (헤더는 sticky)
  flex: 1 1 0;
  min-width: 0;

  &__name {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;

    // 트리 깊이는 왼쪽 여백으로 표현한다. (진단타입 > 설비 > 데이터)
    &--equipment {
      padding-left: 24px;
    }

    &--sensor {
      padding-left: 50px;
    }
  }

  &__toggle {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }

  &__label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
