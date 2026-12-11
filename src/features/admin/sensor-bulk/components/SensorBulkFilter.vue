<template>
  <FilterBar class="sensor-bulk-filter" @reset="emit('reset')" @search="emit('search')">
    <AppSelect
      :model-value="filters.mainLine"
      :options="nodeOptions('MAINLINE')"
      label="메인라인"
      placeholder="선택"
      :width="200"
      clearable
      @update:model-value="emit('update-filter', 'mainLine', String($event ?? ''))"
    />
    <AppSelect
      :model-value="filters.subLine"
      :options="filters.mainLine ? nodeOptions('SUBLINE', Number(filters.mainLine)) : []"
      :disabled="!filters.mainLine"
      label="설비"
      placeholder="선택"
      :width="200"
      clearable
      @update:model-value="emit('update-filter', 'subLine', String($event ?? ''))"
    />
    <AppSelect
      :model-value="filters.unitId"
      :options="unitOptions"
      :disabled="!filters.subLine"
      label="유닛"
      placeholder="선택"
      :width="200"
      clearable
      @update:model-value="emit('update-filter', 'unitId', String($event ?? ''))"
    />
    <AppSelect
      :model-value="filters.diagTypeCode"
      :options="diagTypeOptions()"
      label="진단타입"
      placeholder="선택"
      :width="200"
      clearable
      @update:model-value="emit('update-filter', 'diagTypeCode', String($event ?? ''))"
    />
    <AppInput
      :model-value="filters.nameKo"
      label="태그명"
      placeholder="검색"
      :width="200"
      @update:model-value="emit('update-filter', 'nameKo', String($event ?? ''))"
    />
  </FilterBar>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppInput, AppSelect } from '@/components/app'
import { FilterBar } from '@/components/common/filter'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useMapNodeTreeOptions } from '@/composables/useMapNodeTreeOptions'

export interface SensorBulkFilters {
  mainLine: string
  subLine: string
  diagTypeCode: string
  unitId: string
  nameKo: string
}

const props = defineProps<{
  filters: SensorBulkFilters
}>()

const emit = defineEmits<{
  search: []
  reset: []
  'update-filter': [key: keyof SensorBulkFilters, value: string]
}>()

const { diagTypeOptions } = useDiagDataTypeOptions()
const { nodeOptions, descendantOptions } = useMapNodeTreeOptions({
  includeEquipment: true,
  hasEquipment: true,
})
const unitOptions = computed(() => {
  if (!props.filters.subLine) return []

  const units = descendantOptions('UNIT', Number(props.filters.subLine))
  // 같은 서브라인에서 이름이 같은 유닛은 조회 결과가 같으므로 하나만 표시한다.
  return [...new Map(units.map((unit) => [unit.label, unit])).values()]
})
</script>
