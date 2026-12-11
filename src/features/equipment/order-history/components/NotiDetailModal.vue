<template>
  <SapDetailModal
    :model-value="modelValue"
    title="노티리스트"
    :items="items"
    :loading="loading"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { getSapNotiDetail, type SapNotiDetailResult } from '@/apis/erpNotis/erpNotiApi'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime } from '@/utils/date'

import type { SapDetailItem } from '../types'
import SapDetailModal from './SapDetailModal.vue'

const props = defineProps<{
  modelValue: boolean
  notiNumber?: string
  // 알람발생시간은 sap-detail에 없어 목록 행(ErpNotiResponse.alarmIssuedAt)에서 넘겨받는다.
  alarmIssuedAt?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const loading = ref(false)
const detail = ref<SapNotiDetailResult>()

// 모달 열릴 때 통지번호로 SAP 노티 상세 조회
watch(
  () => [props.modelValue, props.notiNumber] as const,
  async ([open, notiNumber]) => {
    if (!open || !notiNumber) {
      return
    }

    detail.value = undefined
    loading.value = true
    detail.value = await callApi(() => getSapNotiDetail(notiNumber), {
      errorToast: { text: '노티 상세 정보를 불러오지 못했습니다.' },
    })
    loading.value = false
  },
)

const items = computed<SapDetailItem[]>(() => {
  const d = detail.value
  return [
    { label: '통지번호', value: d?.notiNumber ?? '' },
    { label: '상태내역', value: d?.statusText ?? '' },
    { label: '통지상태코드', value: d?.phase ?? '' },
    {
      label: '알람발생시간',
      // sap-detail이 정상 응답(d 존재)일 때만 표시. 실패 시 다른 필드처럼 '-'로 둔다.
      value: d && props.alarmIssuedAt ? formatDateTime(props.alarmIssuedAt) : '',
    },
    { label: '우선순위', value: d?.priority ?? '' },
    { label: '우선순위명', value: d?.priorityName ?? '' },
    { label: '통지범주', value: d?.notiCategory ?? '' },
    { label: '통지범주내역', value: d?.notiCategoryName ?? '' },
    { label: '오더번호', value: d?.orderNumber ?? '' },
    { label: '기능위치', value: d?.functionLocation ?? '' },
    { label: '설비번호', value: d?.equipmentNo ?? '' },
    { label: '기능위치명', value: d?.functionLocName ?? '' },
    { label: '설비명', value: d?.equipmentName ?? '' },
    { label: '계획플랜트(권역)', value: d?.plantCode ?? '' },
    { label: '계획자그룹(그룹코드)', value: d?.plannerGroup ?? '' },
    { label: '계획플랜트(권역)명', value: d?.plantName ?? '' },
    { label: '계획자그룹(그룹코드)명', value: d?.plannerGroupName ?? '' },
    { label: '작업장', value: d?.workCenter ?? '' },
    { label: '작업장명', value: d?.workCenterName ?? '' },
    { label: '유지보수플랜트(소속)', value: d?.maintPlantCode ?? '' },
    { label: '통지일', value: d?.notiDate ?? '' },
    { label: '유지보수플랜트(소속)명', value: d?.maintPlantName ?? '' },
    { label: '요청자 사번', value: d?.requesterEmpNo ?? '' },
    { label: '요청자 사번 내역', value: d?.requesterEmpName ?? '' },
    { label: '희망 시작일자', value: d?.desiredStartDate ?? '' },
    { label: '희망 종료일자', value: d?.desiredEndDate ?? '' },
    { label: '통지내역', value: d?.notiText ?? '' },
    { label: '요청사항', value: d?.requestText ?? '' },
  ]
})
</script>
