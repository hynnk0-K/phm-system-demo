<template>
  <HeaderMyPageSection :title="t('LOGIN.CHANGE_PASSWORD')" icon="key">
    <AppInput
      v-model="passwordForm.currentPassword"
      type="password"
      :placeholder="t('LOGIN.CURRENT_PASSWORD')"
      full-width
    />
    <AppInput
      v-model="passwordForm.newPassword"
      type="password"
      :placeholder="t('LOGIN.NEW_PASSWORD')"
      full-width
    />
    <div class="my-page-password__row">
      <AppInput
        v-model="passwordForm.newPasswordConfirm"
        type="password"
        :placeholder="t('LOGIN.NEW_PASSWORD_INPUT')"
        full-width
      />
      <AppButton
        variant="line"
        size="sm"
        :loading="isSubmitting"
        :disabled="isSubmitDisabled"
        @click="handleChangePassword"
      >
        <Typography as="span" variant="label-md-sb" color="var(--color-neutral-gray-700)">
          {{ t('BUTTON.CHANGE') }}
        </Typography>
      </AppButton>
    </div>
  </HeaderMyPageSection>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { changePassword } from '@/apis/auth/authApi'
import { AppButton, AppInput, Typography } from '@/components/app'
import { useAuthStore } from '@/stores/auth'
import { callApi } from '@/utils/api/callApi'
import { toast } from '@/utils/toast'

import HeaderMyPageSection from './HeaderMyPageSection.vue'

const { t } = useI18n()
const authStore = useAuthStore()

const passwordForm = reactive({
  currentPassword: '',
  newPassword: '',
  newPasswordConfirm: '',
})

const isSubmitting = ref(false)

const isSubmitDisabled = computed(
  () =>
    isSubmitting.value ||
    !passwordForm.currentPassword ||
    !passwordForm.newPassword ||
    !passwordForm.newPasswordConfirm,
)

async function handleChangePassword(): Promise<void> {
  if (isSubmitting.value) {
    return
  }

  if (passwordForm.newPassword !== passwordForm.newPasswordConfirm) {
    toast.error(t('LOGIN.ERROR_PASSWORD_MISMATCH'), { title: t('LOGIN.CHANGE_PASSWORD') })
    return
  }

  const result = await callApi(
    () =>
      changePassword({
        empNo: authStore.user?.empNo,
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }),
    {
      loading: isSubmitting,
      successToast: { text: t('LOGIN.CHANGE_PASSWORD_SUCCESS'), title: t('LOGIN.CHANGE_PASSWORD') },
      errorToast: { title: t('LOGIN.CHANGE_PASSWORD') },
    },
  )

  if (!result) {
    return
  }

  passwordForm.currentPassword = ''
  passwordForm.newPassword = ''
  passwordForm.newPasswordConfirm = ''
}
</script>

<style scoped lang="scss">
.my-page-password {
  &__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px;
    align-items: start;
  }
}
</style>
