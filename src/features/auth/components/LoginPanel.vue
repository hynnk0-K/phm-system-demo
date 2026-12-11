<template>
  <section class="login-panel">
    <div class="login-panel__title">
      <p class="login-panel__site-name">
        {{ t('LOGIN.BRAND') }}
      </p>
      <h1 class="login-panel__product-name">PHM System</h1>
    </div>

    <div class="login-panel__body">
      <AppTabs v-model="activeLoginTab" :items="loginTabs" class="login-panel__tabs" stretch />

      <form class="login-form" @submit.prevent="handleSubmit">
        <div v-if="activeLoginTab === 'local'" class="login-form__fields">
          <AppInput
            v-model="empNo"
            :disabled="isSubmitting"
            full-width
            size="lg"
            type="text"
            placeholder="ID"
            autocomplete="username"
          />

          <AppInput
            v-model="password"
            :disabled="isSubmitting"
            full-width
            size="lg"
            type="password"
            placeholder="PW"
            autocomplete="current-password"
          />
        </div>

        <!-- SSO: 회사(공장 코드) 선택 → 간편 로그인 시 해당 SSO로 리다이렉트 -->
        <div v-else class="login-form__fields">
          <AppSelect
            v-model="ssoCompany"
            :options="ssoCompanyOptions"
            size="lg"
            full-width
            :teleported="false"
            placeholder="회사 선택"
          />
        </div>

        <div
          class="login-form__options"
          :class="{ 'login-form__options--sso': activeLoginTab === 'sso' }"
        >
          <AppCheckbox
            v-if="activeLoginTab === 'local'"
            v-model="isRememberId"
            :label="t('LOGIN.SAVE_ID')"
          />

          <!-- 다국어 전환 UI는 현재 미사용
          <div class="login-form__language">
            <Typography
              variant="body-md-m"
              as="label"
              color="var(--color-neutral-gray-700)"
              for="login-language-select"
              line-height="16px"
            >
              {{ t('LOGIN.LANGUAGE') }}
            </Typography>
            <AppSelect
              id="login-language-select"
              v-model="selectedLocale"
              :options="languageOptions"
              size="md"
              :width="120"
              :teleported="false"
              @update:model-value="handleLocaleChange"
            />
          </div>
          -->
        </div>

        <Typography
          v-if="errorMessage"
          class="login-form__feedback"
          variant="body-sm-m"
          as="p"
          color="var(--color-system-red-500)"
        >
          {{ errorMessage }}
        </Typography>

        <AppButton
          v-if="activeLoginTab === 'local'"
          class="login-form__submit"
          :loading="isSubmitting"
          :disabled="isSubmitDisabled"
          native-type="submit"
          variant="fill"
          size="xl"
        >
          {{ t('LOGIN.LOGIN') }}
        </AppButton>

        <AppButton
          v-else
          class="login-form__submit"
          native-type="button"
          variant="fill"
          size="xl"
          @click="handleSsoLogin"
        >
          간편 로그인
        </AppButton>
      </form>

      <AppButton
        variant="text"
        size="sm"
        color="var(--color-neutral-gray-500)"
        @click="isResetPasswordModalOpen = true"
      >
        {{ t('LOGIN.FIND_PASSWORD') }}
      </AppButton>
    </div>

    <ResetPasswordModal v-model="isResetPasswordModalOpen" />

    <ChangePasswordModal
      v-model="requiresPasswordChange"
      :emp-no="empNo"
      @changed="handlePasswordChanged"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { logout, ssoAuthorize } from '@/apis/auth/authApi'
import { AppButton, AppCheckbox, AppInput, AppSelect, AppTabs, Typography } from '@/components/app'
import { useLogin } from '@/features/auth/useLogin'
import { callApi } from '@/utils/api/callApi'
import { getStorageItem, removeStorageItem, setStorageItem, STORAGE_KEYS } from '@/utils/storage'

import ChangePasswordModal from './ChangePasswordModal.vue'
import ResetPasswordModal from './ResetPasswordModal.vue'

// 아이디 저장: 체크 시 사번만 localStorage에 보관
const rememberedEmpNo = getStorageItem(STORAGE_KEYS.rememberedEmpNo) ?? ''

const activeLoginTab = ref('local')
const empNo = ref(rememberedEmpNo)
const password = ref('')
const isRememberId = ref(Boolean(rememberedEmpNo))
const isResetPasswordModalOpen = ref(false)
const { t } = useI18n()

const { errorMessage, isSubmitting, requiresPasswordChange, submit } = useLogin()

const loginTabs = [
  { label: 'Local', name: 'local' },
  { label: 'SSO', name: 'sso' },
]

// SSO 회사(공장 코드). 간편 로그인 시 /ssoLogin/{code} 로 이동 → BE가 OIDC 인증 후 retpg로 세션 세팅하며 복귀.
const ssoCompanyOptions = [
  { label: '데모 법인 A', value: 'DEMOA_W' },
  { label: '데모 법인 B', value: 'DEMOB_W' },
]
const ssoCompany = ref('DEMOA_W')

// 간편 로그인: authorize API로 authorizeUrl을 받아 SSO SSO로 이동한다.
// plantCd/scrId는 제조포털 진입에서만 넘어오는 값이라 로그인 화면 진입에서는 보내지 않는다.
// 반드시 클릭 시에만 호출한다(마운트 선호출 금지) — 호출마다 SSO state 1회용 등록 + PHM 세션이 쌓인다.
async function handleSsoLogin(): Promise<void> {
  errorMessage.value = ''

  const response = await callApi(() => ssoAuthorize({ siteCode: ssoCompany.value }), {
    errorToast: false,
  })

  if (response?.data?.available && response.data.authorizeUrl) {
    window.location.href = response.data.authorizeUrl
    return
  }

  // available:false(SSO 서버 장애) 또는 SSO 미동작(404 등) → 아이디/비밀번호 로그인으로 폴백 안내
  activeLoginTab.value = 'local'
  errorMessage.value = 'SSO 서버에 연결할 수 없습니다. 아이디와 비밀번호로 로그인해 주세요.'
}

// 로컬 로그인 버튼 전용 비활성 조건 (SSO 탭은 간편 로그인 버튼이 별도라 무관)
const isSubmitDisabled = computed(
  () => !empNo.value.trim() || !password.value || isSubmitting.value,
)

// 체크 상태에 따라 저장된 사번을 갱신/삭제
function persistRememberedEmpNo(): void {
  const trimmedEmpNo = empNo.value.trim()

  if (isRememberId.value && trimmedEmpNo) {
    setStorageItem(STORAGE_KEYS.rememberedEmpNo, trimmedEmpNo)
  } else {
    removeStorageItem(STORAGE_KEYS.rememberedEmpNo)
  }
}

async function handleSubmit(): Promise<void> {
  persistRememberedEmpNo()
  await submit({
    empNo: empNo.value,
    password: password.value,
  })
}

// 첫 로그인 비밀번호 변경 성공 후: 서버 세션까지 끊고 새 비밀번호로 재로그인하도록 입력 초기화
async function handlePasswordChanged(): Promise<void> {
  await callApi(() => logout(), { errorToast: false })
  password.value = ''
}
</script>

<style scoped lang="scss">
.login-panel {
  width: 100%;
  max-width: 492px;
  padding: 60px 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background-color: var(--color-neutral-white);
  box-shadow: 0 0 10px rgb(0 0 0 / 10%);

  &__title {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    text-align: center;
    color: var(--color-primary-500);
    white-space: nowrap;
  }

  &__site-name {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0;
  }

  &__product-name {
    margin: 0;
    font-size: 32px;
    font-weight: 800;
    line-height: 1.5;
    letter-spacing: 0;
  }

  &__body {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
  }

  &__tabs {
    width: 100%;
  }
}

.login-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__fields {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &__options {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;

    &--sso {
      justify-content: flex-end;
    }
  }

  &__feedback {
    width: 100%;
    margin-top: -8px;
  }

  &__submit {
    margin-top: 8px;
    font-size: 22px;
    font-weight: 700;
  }
}

@media (max-width: 540px) {
  .login-panel {
    padding: 48px 24px;
  }

  .login-form {
    &__options {
      align-items: flex-start;
      flex-direction: column;
      gap: 12px;
    }
  }
}
</style>
