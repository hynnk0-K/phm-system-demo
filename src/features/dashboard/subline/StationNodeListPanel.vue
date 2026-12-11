<template>
  <section class="station-node-list-panel">
    <header class="station-node-list-panel__header">
      <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">호기 목록</Typography>
    </header>

    <AppTable
      class="station-node-list-panel__table"
      :columns="columns"
      :data="rows"
      :total="rows.length"
      :selected-row-ids="selectedRowIds"
      hide-footer
      row-clickable
      :show-row-number="false"
      empty-text="호기가 없습니다."
      @row-click="handleRowClick"
    />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import { useMapNodeTreeOptions } from '@/composables/useMapNodeTreeOptions'

interface StationRow {
  id: number
  name: string
}

const props = defineProps<{
  nodeId?: number
  selectedStationId?: number
}>()

const emit = defineEmits<{
  'update:selectedStationId': [nodeId: number | undefined]
}>()

const { nodeOptions } = useMapNodeTreeOptions({ hasEquipment: true })

const columns: AppTableColumn<StationRow>[] = [
  { accessorKey: 'name', header: '호기', enableSorting: false },
]

// 현재 서브라인(nodeId)의 하위 호기 목록. 설비 정보는 호기 화면이 따로 조회하므로 호기명만 쓴다.
const rows = computed<StationRow[]>(() => {
  if (props.nodeId === undefined) return []

  return nodeOptions('STATION', props.nodeId).map((option) => ({
    id: Number(option.value),
    name: option.label,
  }))
})

const selectedRowIds = computed(() =>
  props.selectedStationId === undefined ? [] : [props.selectedStationId],
)

// 행 클릭 → 도면에서 해당 호기 마커를 활성화. 같은 행 재클릭 시 해제(위젯 닫힘)
function handleRowClick(row: StationRow): void {
  const next = props.selectedStationId === row.id ? undefined : row.id
  emit('update:selectedStationId', next)
}
</script>

<style scoped lang="scss">
.station-node-list-panel {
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
