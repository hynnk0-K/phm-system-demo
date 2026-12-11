<template>
  <SelectListModal
    :model-value="modelValue"
    title="PLC 설정"
    filter-label="Asset 목록"
    :items="assets"
    :columns="columns"
    :get-row-id="(row) => row.assetId"
    :search-keys="['assetId', 'assetName']"
    :selected-id="selectedAssetId"
    @update:model-value="emit('update:modelValue', $event)"
    @select="emit('select', $event)"
  />
</template>

<script setup lang="ts">
import { SelectListModal } from '@/components/common/feedback'
import { type DataTableColumn } from '@/components/data-table'

import type { PlcAssetRow } from '../types'

defineProps<{
  modelValue: boolean
  selectedAssetId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  select: [asset: PlcAssetRow]
}>()

const assets: PlcAssetRow[] = [
  {
    id: 1,
    assetId:
      'AssetCentre(b623456789io0-36a)AssetCentre(b623456789io0-36a)AssetCentre(b623456789io0-36a)',
    assetName: 'Press #4',
  },
  { id: 2, assetId: 'AssetCentre(b623456789io0-37b)', assetName: 'RBT 503-5' },
  { id: 3, assetId: 'AssetCentre(b623456789io0-38e)', assetName: 'RBT 503-4' },
]

const columns: DataTableColumn<PlcAssetRow>[] = [
  { id: 'assetId', accessorKey: 'assetId', header: 'Asset ID' },
  { accessorKey: 'assetName', header: 'Asset명', width: 240 },
]
</script>
