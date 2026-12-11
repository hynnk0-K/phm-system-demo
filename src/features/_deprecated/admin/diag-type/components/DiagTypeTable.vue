<template>
  <ContentSection title="진단타입 목록" class="diag-type-table">
    <template #header-left>
      <FilterChips :chips="filterChips" @remove="emit('remove-filter', $event)" />
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      row-clickable
      :get-row-id="(row) => row.id"
      :selected-row-ids="selectedDiagId ? [selectedDiagId] : []"
      @row-click="handleRowClick"
    >
      <template #cell-typeCode="{ row }">
        {{ diagTypeLabel(row.original.typeCode) }}
      </template>

      <template #cell-sensorLocation="{ row }">
        <AppButton
          size="sm"
          variant="line"
          tone="secondary"
          @click.stop="openSensorLocationSettings(row.original)"
        >
          설정
        </AppButton>
      </template>
    </AppTable>

    <SensorLocationSettingsModal
      v-model="isSensorLocationModalOpen"
      :equipment-diag-id="selectedDiagType?.id"
      :station-node-id="selectedDiagType?.stationNodeId"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import {
  type EquipmentDiagResponse,
  getEquipmentDiagList,
} from '@/apis/equipments/equipmentDiagApi'
import { AppButton } from '@/components/app'
import { FilterChips } from '@/components/common/filter'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import type { SearchFilterChip } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'

import type { DiagTypeFilters } from './DiagTypeFilter.vue'
import SensorLocationSettingsModal from './SensorLocationSettingsModal.vue'

interface DiagTypeRow {
  id: number
  equipmentId: number | undefined
  stationNodeId: number | undefined
  stationName: string
  equipmentName: string
  typeCode: string
  typeAttribute: string
}

const props = defineProps<{
  appliedFilters: DiagTypeFilters
  filterChips: SearchFilterChip[]
  selectedDiagId?: number
  selectedDiagTypeCode?: string
  selectedTypeAttribute?: string
}>()

const emit = defineEmits<{
  'remove-filter': [key: string]
  'update:selectedDiagId': [id: number | undefined]
  'update:selectedDiagTypeCode': [typeCode: string | undefined]
  'update:selectedTypeAttribute': [typeAttribute: string | undefined]
}>()

const { getLabel: diagTypeLabel } = useCodeOptions('EQUIPMENT_DIAG_TYPE')
const isSensorLocationModalOpen = ref(false)
const selectedDiagType = ref<DiagTypeRow>()

const columns: AppTableColumn<DiagTypeRow>[] = [
  { accessorKey: 'stationName', header: '호기명' },
  { accessorKey: 'equipmentName', header: '설비명' },
  { id: 'typeCode', accessorKey: 'typeCode', header: '진단타입' },
  { id: 'sensorLocation', header: '센서 위치', width: 100 },
]

function mapResponseToRow(item: EquipmentDiagResponse): DiagTypeRow {
  return {
    id: item.id ?? 0,
    equipmentId: item.equipmentId,
    stationNodeId: item.stationNodeId,
    stationName: item.stationName ?? '',
    equipmentName: item.equipmentName ?? '',
    typeCode: item.typeCode ?? '',
    typeAttribute: item.typeAttribute ?? '',
  }
}

const { rows, total, loading, page, pageSize } = useAppTableData<DiagTypeRow>(
  async ({ page, pageSize }) => {
    const result = await callApi(
      () =>
        getEquipmentDiagList({
          page: page - 1,
          size: pageSize,
          typeCode: props.appliedFilters.typeCode || undefined,
          stationName: props.appliedFilters.stationName || undefined,
          equipmentName: props.appliedFilters.equipmentName || undefined,
        }),
      {
        errorToast: { text: '진단타입 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
)

function handleRowClick(row: DiagTypeRow): void {
  if (row.id <= 0) return
  emit('update:selectedDiagId', row.id)
  emit('update:selectedDiagTypeCode', row.typeCode || undefined)
  emit('update:selectedTypeAttribute', row.typeAttribute || undefined)
}

// 페이지/필터 변경으로 선택된 행이 사라지면 선택 해제한다.
watch(rows, (next) => {
  if (props.selectedDiagId && !next.some((row) => row.id === props.selectedDiagId)) {
    emit('update:selectedDiagId', undefined)
    emit('update:selectedDiagTypeCode', undefined)
    emit('update:selectedTypeAttribute', undefined)
  }
})

function openSensorLocationSettings(row: DiagTypeRow): void {
  selectedDiagType.value = row
  isSensorLocationModalOpen.value = true
}
</script>

<style scoped lang="scss">
.diag-type-table {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
}
</style>
