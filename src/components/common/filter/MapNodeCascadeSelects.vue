<template>
  <AppSelect
    :model-value="selectedMainLines"
    :options="mainLineOptions"
    label="메인라인"
    :multiple="multiple"
    placeholder="검색"
    :width="fieldWidth"
    @update:model-value="(value) => emit('update-filter', 'mainLine', toFilterValue(value))"
  />
  <AppSelect
    :model-value="selectedSubLines"
    :options="subLineOptions"
    :disabled="requireParentSelection && !filters.mainLine"
    label="설비"
    :multiple="multiple"
    placeholder="검색"
    :width="fieldWidth"
    @update:model-value="(value) => emit('update-filter', 'subLine', toFilterValue(value))"
  />
  <!-- 서브라인과 스테이션 사이에 화면별 필터(예: 기간)를 끼워 넣고 싶을 때 사용 -->
  <slot name="after-subline" />
  <AppSelect
    :model-value="selectedStations"
    :options="stationOptions"
    :disabled="requireParentSelection && !filters.subLine"
    :label="stationLabel"
    :multiple="multiple"
    virtualized
    filterable
    placeholder="검색"
    :width="fieldWidth"
    @update:model-value="(value) => emit('update-filter', 'station', toFilterValue(value))"
  />
  <AppSelect
    v-if="showUnit"
    :model-value="toSelected(filters.unit ?? '')"
    :options="unitOptions"
    :disabled="requireParentSelection && !filters.station"
    :label="t('FILTER_UNIT', '유닛')"
    :multiple="multiple"
    virtualized
    filterable
    :placeholder="t('FILTER_SEARCH', '검색')"
    :width="fieldWidth"
    @update:model-value="(value) => emit('update-unit', toFilterValue(value))"
  />
  <!-- includeEquipment=true 일 때만 노출. 설비는 map-tree STATION 하위(5번째 레벨) -->
  <AppSelect
    v-if="includeEquipment"
    :model-value="selectedEquipments"
    :options="equipmentOptionList"
    :disabled="isEquipmentSelectDisabled"
    label="설비명"
    :multiple="isEquipmentMultiple"
    placeholder="검색"
    :width="equipmentWidth"
    @update:model-value="(value) => emit('update-equipment', toEquipmentFilterValue(value))"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { AppSelect } from '@/components/app'
import { useMapNodeTreeOptions } from '@/composables/useMapNodeTreeOptions'
import {
  toFilterId,
  toFilterIds,
  toFilterValue,
  toFilterValues,
  toMultiFilterValue,
} from '@/utils/convert'

// 샵>메인라인>서브라인>스테이션 종속 노드 필터. 샵은 항상 단일.
// 기본은 메인라인/서브라인/스테이션이 멀티셀렉트(쉼표 결합)이며, multiple=false면 전부 단일 선택.
export type MapNodeFilterKey = 'mainLine' | 'subLine' | 'station'

// includeEquipment 사용 시 설비 선택값은 filters.equipmentId(쉼표 결합 id)로 읽는다.
// 다른 키와 달리 별도 이벤트(update-equipment)로 emit해 설비를 안 쓰는 화면은 영향받지 않는다.
const props = withDefaults(
  defineProps<{
    filters: Record<MapNodeFilterKey, string> & { equipmentId?: string; unit?: string }
    includeUnit?: boolean
    hideUnit?: boolean
    requireParentSelection?: boolean
    stationLabel?: string
    includeEquipment?: boolean
    multiple?: boolean
    // 설비만 따로 지정하고 싶을 때 사용. 미지정 시 multiple 을 따른다.
    equipmentMultiple?: boolean
    // 설비 셀렉트 폭. 다중 선택으로 태그가 많이 쌓이는 화면은 넓게 준다.
    equipmentWidth?: number | string
    // 메인라인~유닛 셀렉트 너비. 한 줄 필터처럼 부모가 너비를 나눠 쓸 때 '100%'를 넘긴다.
    fieldWidth?: number | string
  }>(),
  {
    includeEquipment: false,
    includeUnit: false,
    requireParentSelection: false,
    stationLabel: '스테이션',
    multiple: true,
    equipmentMultiple: undefined,
    equipmentWidth: 200,
    fieldWidth: 200,
  },
)

const emit = defineEmits<{
  'update-filter': [key: MapNodeFilterKey, value: string]
  'update-equipment': [value: string]
  'update-unit': [value: string]
}>()

const { t } = useI18n()
const { nodeOptions, equipmentOptions, descendantOptions } = useMapNodeTreeOptions({
  includeEquipment: props.includeEquipment,
  hasEquipment: true,
})

// 부모 선택값(쉼표 결합 문자열)을 자식 옵션 필터용 id로 변환. 멀티면 배열, 단일이면 단일 id.
function toParentIds(value: string): number | number[] | undefined {
  return props.multiple ? toFilterIds(value) : toFilterId(value)
}

// 셀렉트 model-value. 멀티면 문자열 배열, 단일이면 문자열 그대로.
function toSelected(value: string): string | string[] {
  return props.multiple ? toFilterValues(value) : value
}

const mainLineOptions = computed(() => nodeOptions('MAINLINE'))
const subLineOptions = computed(() => nodeOptions('SUBLINE', toParentIds(props.filters.mainLine)))
const stationOptions = computed(() => nodeOptions('STATION', toParentIds(props.filters.subLine)))

// 부모를 선택하지 않으면 전체, 선택하면 해당 계층 아래 유닛만 표시한다.
const unitScope = computed(
  () => props.filters.station || props.filters.subLine || props.filters.mainLine,
)
const unitOptions = computed(() => descendantOptions('UNIT', toParentIds(unitScope.value)))
const showUnit = computed(() => props.includeUnit && !props.hideUnit)

const selectedMainLines = computed(() => toSelected(props.filters.mainLine))
const selectedSubLines = computed(() => toSelected(props.filters.subLine))
const selectedStations = computed(() => toSelected(props.filters.station))

// 설비: 선택된 스테이션 하위로 한정, 선택값은 filters.equipmentId
const isEquipmentMultiple = computed(() => props.equipmentMultiple ?? props.multiple)
// 상위 선택이 필요한데 아직 고르지 않았으면 설비 셀렉트는 비활성이다.
const isEquipmentSelectDisabled = computed(
  () =>
    props.requireParentSelection && !(showUnit.value ? props.filters.unit : props.filters.station),
)
const equipmentOptionList = computed(() => {
  // 비활성 상태에서도 전체 설비(수천 개)를 선택지로 그리면 화면이 수 초간 멈추므로 비워 둔다.
  if (isEquipmentSelectDisabled.value) return []
  if (!props.includeUnit) return equipmentOptions(toParentIds(props.filters.station))
  const scope = props.hideUnit ? props.filters.station : props.filters.unit || unitScope.value
  return descendantOptions('EQUIPMENT', toParentIds(scope))
})
const selectedEquipments = computed(() => {
  const value = props.filters.equipmentId ?? ''
  return isEquipmentMultiple.value ? toFilterValues(value) : value
})

// 설비 셀렉트 값 → 필터 문자열. 멀티면 쉼표 결합, 단일이면 값 그대로.
function toEquipmentFilterValue(value: string | number | (string | number)[] | undefined): string {
  return isEquipmentMultiple.value ? toMultiFilterValue(value) : toFilterValue(value)
}
</script>
