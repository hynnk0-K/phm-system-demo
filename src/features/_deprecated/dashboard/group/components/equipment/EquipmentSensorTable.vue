<template>
  <DataTable
    class="equipment-sensor-table"
    :columns="sensorColumns"
    :data="sensors"
    :total="sensors.length"
    :page="1"
    :page-size="sensors.length"
    fit-width
    hide-footer
  >
    <template #cell-status="{ row }">
      <AppChip :variant="row.original.status" :label="getLabel(row.original.status)" />
    </template>
  </DataTable>
</template>

<script setup lang="ts">
import { AppChip } from '@/components/app'
import { DataTable, type DataTableColumn } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'

import type { EquipmentListSensor } from './types'

const { getLabel } = useCodeOptions('HEALTH_STATUS')

defineProps<{
  sensors: EquipmentListSensor[]
}>()

const sensorColumns: DataTableColumn<EquipmentListSensor>[] = [
  { accessorKey: 'name', header: '센서' },
  { accessorKey: 'diagnosisType', header: '진단타입', width: 70 },
  { accessorKey: 'status', header: '상태', width: 70 },
]
</script>

<style scoped lang="scss">
.equipment-sensor-table {
  width: 100%;
  height: 150px;
}
</style>
