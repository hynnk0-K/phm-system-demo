<template>
  <AppModal
    :model-value="modelValue"
    :title="t('LOGIN.ISSUE_TEMP_PASSWORD')"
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
    <div class="reset-password-modal">
      <div class="reset-password-modal__row">
        <Typography
          class="reset-password-modal__label"
          variant="body-md-m"
          as="label"
          color="var(--color-neutral-gray-700)"
          line-height="16px"
        >
          {{ t('LOGIN.EMPLOYEE_NO') }}
        </Typography>
        <AppInput
          id="reset-password-emp-no"
          v-model="form.empNo"
          :placeholder="t('COMMON.INPUT_PLACEHOLDER')"
          full-width
          size="md"
          type="text"
          :error="Boolean(empNoError)"
          :error-message="empNoError"
          @update:model-value="empNoError = ''"
        />
      </div>

      <div class="reset-password-modal__row">
        <Typography
          class="reset-password-modal__label"
          variant="body-md-m"
          as="label"
          color="var(--color-neutral-gray-700)"
          line-height="16px"
        >
          {{ t('LOGIN.EMAIL') }}
        </Typography>
        <div class="reset-password-modal__with-action">
          <AppInput
            id="reset-password-email"
            v-model="form.email"
            :placeholder="t('COMMON.INPUT_PLACEHOLDER')"
            full-width
            size="md"
            type="text"
            autocomplete="email"
            :error="Boolean(emailError)"
            :error-message="emailError"
            @update:model-value="handleEmailInput"
            @keyup.enter="handleEmailCheck"
          />
          <div class="reset-password-modal__action">
            <AppButton variant="line" size="sm" :disabled="isSubmitting" @click="handleEmailCheck">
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

import { resetPassword } from '@/apis/auth/authApi'
import { AppButton, AppInput, AppModal, Typography } from '@/components/app'
import { callApi } from '@/utils/api/callApi'

const { t } = useI18n()

defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submitted: []
}>()

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const isSubmitting = ref(false)
const empNoError = ref('')
const emailError = ref('')
// 이메일 옆 확인을 통과해야 submit 가능
const isEmailChecked = ref(false)
const form = ref({
  empNo: '',
  email: '',
})

const isConfirmDisabled = computed(
  () =>
    isSubmitting.value ||
    !form.value.empNo.trim() ||
    !form.value.email.trim() ||
    !isEmailChecked.value,
)

function validateEmail(): boolean {
  const email = form.value.email.trim()

  if (!email) {
    emailError.value = t('LOGIN.ERROR_EMAIL_REQUIRED')
    return false
  }

  if (!EMAIL_PATTERN.test(email)) {
    emailError.value = t('LOGIN.ERROR_EMAIL_INVALID')
    return false
  }

  emailError.value = ''
  return true
}

function resetForm(): void {
  form.value = { empNo: '', email: '' }
  empNoError.value = ''
  emailError.value = ''
  isEmailChecked.value = false
}

function close() {
  emit('update:modelValue', false)
}

// 이메일 입력이 바뀌면 이전 확인 결과를 무효화
function handleEmailInput() {
  emailError.value = ''
  isEmailChecked.value = false
}

// 이메일 옆 확인: 형식/필수값 검증 통과 시에만 하단 확인 활성화
function handleEmailCheck() {
  isEmailChecked.value = validateEmail()
}

// 하단 확인: 임시 비밀번호 발급 요청
async function handleConfirm(): Promise<void> {
  if (isSubmitting.value) {
    return
  }

  if (!form.value.empNo.trim()) {
    empNoError.value = t('LOGIN.ERROR_EMP_NO_REQUIRED')
    return
  }

  if (!validateEmail()) {
    return
  }

  const result = await callApi(
    () =>
      resetPassword({
        empNo: form.value.empNo.trim(),
        email: form.value.email.trim(),
      }),
    {
      loading: isSubmitting,
      successToast: {
        title: t('LOGIN.ISSUE_TEMP_PASSWORD'),
        text: t('LOGIN.RESET_PASSWORD_SUCCESS'),
      },
    },
  )

  if (!result) {
    return
  }

  resetForm()
  emit('submitted')
  close()
}
</script>

<style scoped lang="scss">
$control-height: 32px;

.reset-password-modal {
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
