<template>
  <section class="subline-list-panel">
    <header class="subline-list-panel__header">
      <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">
        설비 목록
      </Typography>
    </header>

    <AppTable
      class="subline-list-panel__table"
      :columns="columns"
      :data="rows"
      :total="rows.length"
      :selected-row-ids="selectedRowIds"
      hide-footer
      row-clickable
      :show-row-number="false"
      empty-text="설비가 없습니다."
      @row-click="handleRowClick"
    />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import { useMapNodeTreeOptions } from '@/composables/useMapNodeTreeOptions'

interface SubLineRow {
  id: number
  name: string
}

const props = defineProps<{
  nodeId?: number
  selectedSublineId?: number
}>()

const emit = defineEmits<{
  'update:selectedSublineId': [nodeId: number | undefined]
}>()

const { nodeOptions } = useMapNodeTreeOptions({ hasEquipment: true })

const columns: AppTableColumn<SubLineRow>[] = [
  { accessorKey: 'name', header: '설비', enableSorting: false },
]

// 현재 메인라인(nodeId)의 하위 서브라인 목록
const rows = computed<SubLineRow[]>(() => {
  if (props.nodeId === undefined) return []

  return nodeOptions('SUBLINE', props.nodeId).map((option) => ({
    id: Number(option.value),
    name: option.label,
  }))
})

const selectedRowIds = computed(() =>
  props.selectedSublineId === undefined ? [] : [props.selectedSublineId],
)

// 행 클릭 → 도면에서 해당 서브라인 마커를 활성화. 같은 행 재클릭 시 해제(위젯 닫힘)
function handleRowClick(row: SubLineRow): void {
  const next = props.selectedSublineId === row.id ? undefined : row.id
  emit('update:selectedSublineId', next)
}
</script>

<style scoped lang="scss">
.subline-list-panel {
  display: flex;
  flex-direction: column;
  flex: 0 0 264px;
  min-height: 0;

  &__header {
    display: flex;
    align-items: center;
    flex: 0 0 32px;
    padding-bottom: 8px;
  }

  &__table {
    flex: 1 1 auto;
    min-height: 0;
  }
}
</style>
