<template>
  <HeaderMyPageSection :title="t('MYPAGE.EDIT_PROFILE')" icon="person">
    <AppInput v-model="profileForm.name" :label="t('MYPAGE.NAME')" full-width />
    <AppInput
      v-model="profileForm.department"
      :label="t('MYPAGE.DEPARTMENT')"
      readonly
      full-width
    />
    <AppInput
      v-model="profileForm.email"
      type="email"
      :placeholder="t('MYPAGE.EMAIL_PLACEHOLDER')"
      full-width
    />
    <AppButton
      variant="fill"
      size="md"
      :loading="isSubmitting"
      :disabled="isSubmitDisabled"
      full-width
      @click="handleSave"
    >
      <Typography as="span" variant="label-lg-sb" color="var(--color-neutral-white)">
        {{ t('BUTTON.SAVE') }}
      </Typography>
    </AppButton>
  </HeaderMyPageSection>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { getUser, updateUser, type UserResponse } from '@/apis/users/userApi'
import { AppButton, AppInput, Typography } from '@/components/app'
import { useAuthStore } from '@/stores/auth'
import { callApi } from '@/utils/api/callApi'

import HeaderMyPageSection from './HeaderMyPageSection.vue'

const { t } = useI18n()

const props = defineProps<{
  userName: string
  departmentName: string
}>()

const authStore = useAuthStore()

const profileForm = reactive({
  name: '',
  department: '',
  email: '',
})

const isSubmitting = ref(false)
// 저장 시 다른 필드를 덮어쓰지 않도록 보관하는 사용자 원본 데이터
const userDetail = ref<UserResponse | null>(null)

const isSubmitDisabled = computed(() => isSubmitting.value || !profileForm.name.trim())

watch(
  () => [props.userName, props.departmentName],
  ([userName, departmentName]) => {
    profileForm.name = userName
    profileForm.department = departmentName
  },
  { immediate: true },
)

// 이메일 등 /me에 없는 값을 채우고, 저장 시 병합 기준으로 쓰기 위해 상세를 불러온다.
onMounted(async () => {
  const id = authStore.user?.id
  if (id === undefined) {
    return
  }

  const detail = await getUser(id)
  if (!detail) {
    return
  }

  userDetail.value = detail
  profileForm.email = detail.email ?? ''
})

async function handleSave(): Promise<void> {
  const id = authStore.user?.id
  if (id === undefined || isSubmitting.value) {
    return
  }

  const base = userDetail.value
  const result = await callApi(
    () =>
      updateUser(id, {
        empNo: base?.empNo,
        companyCd: base?.companyCd,
        roleCode: base?.roleCode,
        plantCode: base?.plantCode,
        language: base?.language,
        isReportRecipient: base?.isReportRecipient,
        manageShop: base?.manageShop,
        name: profileForm.name,
        email: profileForm.email,
      }),
    {
      loading: isSubmitting,
      successToast: { text: t('MYPAGE.SAVE_SUCCESS'), title: t('MYPAGE.EDIT_PROFILE') },
      errorToast: { title: t('MYPAGE.EDIT_PROFILE') },
    },
  )

  if (!result) {
    return
  }

  await authStore.refreshUser().catch(() => undefined)
}
</script>
