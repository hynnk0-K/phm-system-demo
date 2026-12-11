<template>
  <!-- 진단타입 셀렉트. 선택지가 하나뿐인 화면(상태 데이터 조회)에서는 hideDiagType으로 감춘다. -->
  <AppSelect
    v-if="!hideDiagType"
    :model-value="selectedDiagTypes"
    :options="diagTypeOptions"
    label="진단타입"
    multiple
    placeholder="검색"
    :width="fieldWidth"
    @update:model-value="
      (value) => emit('update-filter', 'diagnosisType', toMultiFilterValue(value))
    "
  />
  <AppSelect
    :model-value="selectedDataTypes"
    :options="dataTypeOptions"
    label="데이터타입"
    multiple
    placeholder="검색"
    :width="fieldWidth"
    :disabled="disableDataType"
    @update:model-value="(value) => emit('update-filter', 'dataType', toMultiFilterValue(value))"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppSelect } from '@/components/app'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { STATUS_PARAM_DIAG_TYPE } from '@/constants/diagType'
import { toFilterValues, toMultiFilterValue } from '@/utils/convert'

// 진단타입 > 데이터타입 종속 필터. 둘 다 멀티셀렉트(쉼표 결합). 값은 코드.
export type DiagDataTypeFilterKey = 'diagnosisType' | 'dataType'

const props = withDefaults(
  defineProps<{
    filters: Record<DiagDataTypeFilterKey, string>
    statusParam?: boolean // 상태 파라미터(STP) 노출 범위. 상태 데이터 조회는 true, 설비 데이터 조회는 false
    hideDiagType?: boolean
    // 데이터타입 셀렉트를 보이되 선택할 수 없게 한다. (설비 상태·예지보전 데이터 조회)
    disableDataType?: boolean
    // 셀렉트 너비. 한 줄 필터처럼 부모가 너비를 나눠 쓸 때 '100%'를 넘긴다.
    fieldWidth?: number | string
  }>(),
  // boolean prop은 넘기지 않으면 Vue가 false로 바꾼다. 미지정(=전체 노출)을 구분하려고 기본값을 undefined로 둔다.
  { statusParam: undefined, fieldWidth: 200 },
)

const emit = defineEmits<{
  'update-filter': [key: DiagDataTypeFilterKey, value: string]
}>()

const { diagTypeOptions: allDiagTypeOptions, dataTypeOptions: dataTypeOptionsFor } =
  useDiagDataTypeOptions()

const selectedDiagTypes = computed(() => toFilterValues(props.filters.diagnosisType))
const selectedDataTypes = computed(() => toFilterValues(props.filters.dataType))

function isStatusParam(code: string): boolean {
  return code === STATUS_PARAM_DIAG_TYPE
}

const diagTypeOptions = computed(() => {
  if (props.statusParam === undefined) return allDiagTypeOptions()
  return allDiagTypeOptions().filter((option) => isStatusParam(option.value) === props.statusParam)
})

// 진단타입 선택 시 데이터타입은 그 하위만 노출 (cascade).
// 미선택이어도 진단타입이 제한된 화면이면 노출 가능한 진단타입의 하위로만 좁힌다.
const dataTypeOptions = computed(() => {
  if (selectedDiagTypes.value.length > 0) {
    return dataTypeOptionsFor(selectedDiagTypes.value)
  }

  if (props.statusParam !== undefined) {
    return dataTypeOptionsFor(diagTypeOptions.value.map((option) => option.value))
  }

  return dataTypeOptionsFor([])
})
</script>
