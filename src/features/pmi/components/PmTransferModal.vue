<template>
  <AppModal
    :model-value="modelValue"
    title="PM 전송"
    width="470px"
    confirm-label="전송"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="submitForm"
  >
    <div class="pm-transfer-modal">
      <div class="pm-transfer-modal__row">
        <FormField label="작성자">
          <AppInput v-model="form.author" size="sm" placeholder="입력" full-width />
        </FormField>

        <FormField label="설비번호">
          <AppInput v-model="form.equipmentNumber" size="sm" placeholder="입력" full-width />
        </FormField>
      </div>

      <div class="pm-transfer-modal__row">
        <FormField label="우선순위">
          <AppSelect
            v-model="form.priority"
            size="sm"
            placeholder="선택"
            full-width
            :options="priorityOptions"
          />
        </FormField>

        <FormField label="통지 범주">
          <AppInput v-model="form.noticeCategory" size="sm" placeholder="입력" full-width />
        </FormField>
      </div>

      <FormField label="통지 내역" full>
        <AppTextarea v-model="form.noticeDetail" placeholder="입력" full-width />
      </FormField>

      <FormField label="요청사항" full>
        <AppTextarea v-model="form.request" placeholder="입력" full-width />
      </FormField>

      <div class="pm-transfer-modal__row">
        <FormField label="희망 시작일">
          <AppDatePicker v-model="form.preferredStartDate" size="md" full-width />
        </FormField>

        <FormField label="희망 종료일">
          <AppDatePicker v-model="form.preferredEndDate" size="md" full-width />
        </FormField>
      </div>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { reactive } from 'vue'

import { AppDatePicker, AppInput, AppModal, AppSelect, AppTextarea } from '@/components/app'
import { FormField } from '@/components/common/form'

defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const priorityOptions = [
  { label: '높음', value: 'high' },
  { label: '보통', value: 'normal' },
  { label: '낮음', value: 'low' },
]

const form = reactive({
  author: '',
  equipmentNumber: '',
  priority: undefined as string | undefined,
  noticeCategory: '',
  noticeDetail: '',
  request: '',
  preferredStartDate: '',
  preferredEndDate: '',
})

function submitForm(): void {
  // TODO: PM 전송 API 미연동 상태. 현재는 닫기만 한다.
  // 실제 구현 시 필요한 것: 전송 대상 컨텍스트(alarmId/설비번호 등) prop, form → 요청 payload 매핑,
  // 전송 API 호출(callApi), 성공 시 submitted emit. (목업 단계라 폼 데이터가 아직 서버로 안 나감)
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.pm-transfer-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;

  &__row {
    display: flex;
    gap: 16px;
    min-width: 0;
  }
}
</style>
