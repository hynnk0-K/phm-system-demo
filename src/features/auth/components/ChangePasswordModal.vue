<template>
  <AppModal
    :model-value="modelValue"
    :title="t('LOGIN.CHANGE_PASSWORD')"
    width="396px"
    :loading="isSubmitting"
    :confirm-disabled="isConfirmDisabled"
    :cancel-label="t('BUTTON.CANCEL')"
    :confirm-label="t('BUTTON.CONFIRM')"
    :close-label="t('BUTTON.CLOSE')"
    @confirm="handleConfirm"
    @closed="resetForm"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="change-password-modal">
      <div class="change-password-modal__row">
        <Typography
          class="change-password-modal__label"
          variant="body-md-m"
          as="label"
          color="var(--color-neutral-gray-700)"
          line-height="16px"
        >
          {{ t('LOGIN.CURRENT_PASSWORD') }}
        </Typography>
        <AppInput
          id="change-password-current"
          v-model="form.currentPassword"
          :placeholder="t('COMMON.INPUT_PLACEHOLDER')"
          full-width
          size="md"
          type="password"
          autocomplete="current-password"
        />
      </div>

      <div class="change-password-modal__row">
        <Typography
          class="change-password-modal__label"
          variant="body-md-m"
          as="label"
          color="var(--color-neutral-gray-700)"
          line-height="16px"
        >
          {{ t('LOGIN.NEW_PASSWORD') }}
        </Typography>
        <AppInput
          id="change-password-new"
          v-model="form.newPassword"
          :placeholder="t('COMMON.INPUT_PLACEHOLDER')"
          full-width
          size="md"
          type="password"
          autocomplete="new-password"
          @update:model-value="handlePasswordInput"
        />
      </div>

      <div class="change-password-modal__row">
        <Typography
          class="change-password-modal__label"
          variant="body-md-m"
          as="label"
          color="var(--color-neutral-gray-700)"
          line-height="16px"
        >
          {{ t('LOGIN.NEW_PASSWORD_INPUT') }}
        </Typography>
        <div class="change-password-modal__with-action">
          <AppInput
            id="change-password-confirm"
            v-model="form.confirmPassword"
            :placeholder="t('COMMON.INPUT_PLACEHOLDER')"
            full-width
            size="md"
            type="password"
            autocomplete="new-password"
            :error="Boolean(confirmError)"
            :error-message="confirmError"
            @update:model-value="handlePasswordInput"
            @keyup.enter="handlePasswordMatchCheck"
          />
          <div class="change-password-modal__action">
            <AppButton
              variant="line"
              size="sm"
              :disabled="isSubmitting"
              @click="handlePasswordMatchCheck"
            >
              {{ t('BUTTON.CONFIRM') }}
            </AppButton>
          </div>
        </div>
      </div>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { changePassword } from '@/apis/auth/authApi'
import { AppButton, AppInput, AppModal, Typography } from '@/components/app'
import { callApi } from '@/utils/api/callApi'

const { t } = useI18n()

const props = defineProps<{
  modelValue: boolean
  empNo: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  changed: []
}>()

const isSubmitting = ref(false)
const confirmError = ref('')
// 옆 확인으로 일치 검증을 통과해야 submit 가능
const isPasswordMatched = ref(false)
const form = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const isConfirmDisabled = computed(
  () =>
    isSubmitting.value ||
    !form.value.currentPassword ||
    !form.value.newPassword ||
    !form.value.confirmPassword ||
    !isPasswordMatched.value,
)

function resetForm() {
  form.value = { currentPassword: '', newPassword: '', confirmPassword: '' }
  confirmError.value = ''
  isPasswordMatched.value = false
}

// 새 비밀번호/확인 입력이 바뀌면 이전 일치 검증 결과를 무효화
function handlePasswordInput() {
  confirmError.value = ''
  isPasswordMatched.value = false
}

function close() {
  emit('update:modelValue', false)
}

// "새 비밀번호"와 동일하게 입력됐는지만 검증
function handlePasswordMatchCheck() {
  if (!form.value.newPassword || !form.value.confirmPassword) {
    isPasswordMatched.value = false
    confirmError.value = t('LOGIN.ERROR_NEW_PASSWORD_REQUIRED')
    return
  }

  if (form.value.newPassword !== form.value.confirmPassword) {
    isPasswordMatched.value = false
    confirmError.value = t('LOGIN.ERROR_PASSWORD_MISMATCH')
    return
  }

  confirmError.value = ''
  isPasswordMatched.value = true
}

async function handleConfirm(): Promise<void> {
  if (isSubmitting.value) {
    return
  }

  if (!isPasswordMatched.value) {
    confirmError.value = t('LOGIN.ERROR_PASSWORD_NOT_CHECKED')
    return
  }

  const result = await callApi(
    () =>
      changePassword({
        empNo: props.empNo,
        currentPassword: form.value.currentPassword,
        newPassword: form.value.newPassword,
      }),
    {
      loading: isSubmitting,
      successToast: {
        title: t('LOGIN.CHANGE_PASSWORD'),
        text: t('LOGIN.CHANGE_PASSWORD_SUCCESS'),
      },
    },
  )

  if (!result) {
    return
  }

  resetForm()
  emit('changed')
  close()
}
</script>

<style scoped lang="scss">
$control-height: 32px;

.change-password-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;

  &__row {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    min-width: 0;
  }

  &__label {
    display: flex;
    flex: 0 0 100px;
    align-items: center;
    min-height: $control-height;
  }

  &__with-action {
    display: flex;
    flex: 1 1 auto;
    align-items: flex-start;
    gap: 4px;
    min-width: 0;
  }

  &__action {
    display: flex;
    align-items: center;
    min-height: $control-height;
  }
}
</style>
