<template>
  <SelectListModal
    :model-value="modelValue"
    title="시스템 설정"
    filter-label="시스템 목록"
    :items="systems"
    :columns="columns"
    :get-row-id="(row) => row.systemId"
    :search-keys="['systemId', 'systemName', 'ip']"
    :selected-id="selectedSystemId"
    @update:model-value="emit('update:modelValue', $event)"
    @select="emit('select', $event)"
  >
    <template #cell-systemId="{ row }">
      <Typography variant="body-lg-m" color="var(--color-neutral-gray-700)" nowrap>
        {{ row.original.systemId }}
      </Typography>
    </template>
  </SelectListModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import { getInfoInterfaceList, type InfoInterfaceResponse } from '@/apis/interfaces/interfaceApi'
import { Typography } from '@/components/app'
import { SelectListModal } from '@/components/common/feedback'
import { type DataTableColumn } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'

import type { PlcSystemRow } from '../types'

const props = defineProps<{
  modelValue: boolean
  selectedSystemId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  select: [system: PlcSystemRow]
}>()

const systems = ref<PlcSystemRow[]>([])

function mapInterfaceToSystemRow(item: InfoInterfaceResponse): PlcSystemRow {
  return {
    id: item.id,
    systemId: item.code ?? '',
    systemName: item.name,
    ip: item.address,
  }
}

async function fetchSystems(): Promise<void> {
  const result = await callApi(() => getInfoInterfaceList({ size: 1000 }), {
    errorToast: { text: '인터페이스 목록을 불러오지 못했습니다.' },
  })
  if (!result) return
  systems.value = result.data.map(mapInterfaceToSystemRow)
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) fetchSystems()
  },
)

const columns: DataTableColumn<PlcSystemRow>[] = [
  { id: 'systemId', accessorKey: 'systemId', header: 'System ID' },
  { accessorKey: 'systemName', header: 'System명' },
  { accessorKey: 'ip', header: 'IP' },
]
</script>
