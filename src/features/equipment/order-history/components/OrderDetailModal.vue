<template>
  <SapDetailModal
    :model-value="modelValue"
    title="오더리스트"
    width="640px"
    :items="items"
    :loading="loading"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { getSapOrderDetail, type SapOrderDetailResult } from '@/apis/erpNotis/erpNotiApi'
import { callApi } from '@/utils/api/callApi'

import type { SapDetailItem } from '../types'
import SapDetailModal from './SapDetailModal.vue'

const props = defineProps<{
  modelValue: boolean
  orderNo?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const loading = ref(false)
const detail = ref<SapOrderDetailResult>()

// 모달 열릴 때 오더번호로 SAP 오더 상세 조회
watch(
  () => [props.modelValue, props.orderNo] as const,
  async ([open, orderNo]) => {
    if (!open || !orderNo) {
      return
    }

    detail.value = undefined
    loading.value = true
    detail.value = await callApi(() => getSapOrderDetail(orderNo), {
      errorToast: { text: '오더 상세 정보를 불러오지 못했습니다.' },
    })
    loading.value = false
  },
)

const items = computed<SapDetailItem[]>(() => {
  const d = detail.value
  return [
    { label: '오더번호', value: d?.orderNo ?? '' },
    { label: '오더내역', value: d?.orderText ?? '' },
    { label: '오더상태', value: d?.orderStatus ?? '' },
    { label: '오더상태 내역', value: d?.orderStatusText ?? '' },
    { label: '보수유형', value: d?.maintenanceType ?? '' },
    { label: '보수유형명', value: d?.maintenanceTypeNm ?? '' },
    { label: '우선순위', value: d?.priority ?? '' },
    { label: '우선순위명', value: d?.priorityName ?? '' },
    { label: '작업유형', value: d?.workType ?? '' },
    { label: '작업유형명', value: d?.workTypeName ?? '' },
    { label: '작업형태', value: d?.workForm ?? '' },
    { label: '작업형태명', value: d?.workFormName ?? '' },
    { label: '작업구분', value: d?.workDivision ?? '' },
    { label: '작업구분명', value: d?.workDivisionName ?? '' },
    { label: '작업범주', value: d?.workCategory ?? '' },
    { label: '작업범주명', value: d?.workCategoryName ?? '' },
    { label: '기능위치', value: d?.functionLocation ?? '' },
    { label: '기능위치명', value: d?.functionLocName ?? '' },
    { label: '설비번호', value: d?.equipmentNo ?? '' },
    { label: '설비명', value: d?.equipmentName ?? '' },
    { label: '유지보수 플랜트(소속)', value: d?.maintPlantCode ?? '' },
    { label: '유지보수 플랜트(소속)명', value: d?.maintPlantName ?? '' },
    { label: '위치', value: d?.location ?? '' },
    { label: '위치명', value: d?.locationName ?? '' },
    { label: '플랜트 섹션', value: d?.plantSection ?? '' },
    { label: '플랜트 섹션명', value: d?.plantSectionName ?? '' },
    { label: '계획플랜트(권역)', value: d?.plantCode ?? '' },
    { label: '계획플랜트(권역)명', value: d?.plantName ?? '' },
    { label: '계획자그룹', value: d?.plannerGroup ?? '' },
    { label: '계획자그룹명', value: d?.plannerGroupName ?? '' },
    { label: '작업장', value: d?.workCenter ?? '' },
    { label: '작업장명', value: d?.workCenterName ?? '' },
    { label: '시작일', value: d?.startDate ?? '' },
    { label: '시작시각', value: d?.startTime ?? '' },
    { label: '종료일', value: d?.endDate ?? '' },
    { label: '종료시각', value: d?.endTime ?? '' },
  ]
})
</script>
