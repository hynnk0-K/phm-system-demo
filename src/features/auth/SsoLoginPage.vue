<template>
  <main class="sso-login">
    <div class="sso-login__visual" aria-hidden="true" />

    <div class="sso-login__content">
      <section class="sso-login__card">
        <!-- 브랜드 타이틀: LoginPanel 과 동일 -->
        <div class="sso-login__title">
          <p class="sso-login__site-name">{{ t('LOGIN.BRAND') }}</p>
          <h1 class="sso-login__product-name">PHM System</h1>
        </div>

        <!-- 로그인 폼 자리: 처리 중 상태로 대체 -->
        <div class="sso-login__status">
          <span class="sso-login__spinner" aria-hidden="true" />
          <Typography variant="body-lg-m" color="var(--color-neutral-gray-700)">
            로그인 중입니다
          </Typography>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { ssoAuthorize, ssoCallback } from '@/apis/auth/authApi'
import { Typography } from '@/components/app'
import { normalizeLocale, setLocale } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { callApi } from '@/utils/api/callApi'
import { toast } from '@/utils/toast'

const { t } = useI18n()

// scrId → 라우트 매핑(프론트 소유). 값이 정해지면 채운다. 미매핑/없음은 홈으로 폴백.
// ponytail: 매핑표 비어있음, scrId 목록 받으면 채운다.
const SCR_ID_ROUTE: Record<string, string> = {}

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// 쿼리에서 단일 문자열만 뽑는다(빈 값/배열은 무시).
function queryString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

function getReturnPath(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^\/(?!\/)[^\\?#\s]*$/.test(value)) return undefined

  const target = router.resolve(value)
  const page = target.matched.at(-1)
  return page && !page.redirect && !target.meta.public ? value : undefined
}

// 제조포털/로그인 화면 진입: authorize로 authorizeUrl을 받아 SSO SSO로 이동.
async function handleAuthorize(siteCode: string): Promise<void> {
  const plantCd = queryString(route.query.plantCd)
  const scrId = queryString(route.query.scrId)
  const pathMatch = route.params.pathMatch
  const path = Array.isArray(pathMatch) ? pathMatch.map(encodeURIComponent).join('/') : pathMatch
  const returnPath = path ? getReturnPath(`/${path}`) : undefined

  const response = await callApi(
    () =>
      ssoAuthorize({
        siteCode,
        // 제조포털이 준 값이 없으면 보내지 않는다.
        ...(plantCd ? { plantCd } : {}),
        ...(scrId ? { scrId } : {}),
        ...(returnPath ? { returnPath } : {}),
      }),
    { errorToast: false },
  )

  if (response?.data?.available && response.data.authorizeUrl) {
    window.location.href = response.data.authorizeUrl
    return
  }

  toast.warning('SSO 서버에 연결할 수 없습니다. 아이디와 비밀번호로 로그인해 주세요.')
  await router.replace({ name: 'login' })
}

// retpg: state·code(또는 error)를 콜백으로 넘겨 세션을 세팅하고 목적지로 이동.
async function handleCallback(): Promise<void> {
  const state = queryString(route.query.state)

  // state 없이 진입(직접 접근 등)하면 처음부터 다시.
  if (!state) {
    await router.replace({ name: 'login' })
    return
  }

  const response = await callApi(() =>
    ssoCallback({
      state,
      code: queryString(route.query.code),
      error: queryString(route.query.error),
      errorDescription: queryString(route.query.error_description),
    }),
  )

  // 실패 시 callApi가 서버 message를 토스트로 노출한다(기본값). 로그인 화면으로 복귀.
  if (!response?.data?.login) {
    await router.replace({ name: 'login' })
    return
  }

  const login = response.data.login

  if (login.language) {
    await setLocale(normalizeLocale(login.language))
  }
  authStore.setUser(login)

  const returnPath = getReturnPath(response.data.returnPath)
  const scrTarget = response.data.scrId ? SCR_ID_ROUTE[response.data.scrId] : undefined
  await router.replace(returnPath ?? scrTarget ?? { name: 'home' })
}

onMounted(async () => {
  const siteCode = queryString(route.params.siteCode)

  // retpg 는 콜백, 그 외(DEMOB_W/DEMOA_W 등)는 authorize 진입.
  if (siteCode === 'retpg') {
    await handleCallback()
    return
  }

  if (!siteCode) {
    await router.replace({ name: 'login' })
    return
  }

  await handleAuthorize(siteCode)
})
</script>

<style scoped lang="scss">
// 로그인 화면(LoginPage/LoginPanel)과 톤을 맞춘 전환 화면.
.sso-login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--color-neutral-white);

  &__visual {
    align-self: stretch;
    flex: 0 0 50%;
    min-height: 100vh;
    background: var(--color-neutral-gray-150) url('/images/login.webp') center / cover no-repeat;
  }

  &__content {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 100vh;
    padding: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  // LoginPanel(.login-panel) 과 동일한 카드. 높이도 로그인 카드(데스크톱 591px)에 맞춘다.
  &__card {
    width: 100%;
    max-width: 492px;
    min-height: 591px;
    padding: 60px 40px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 32px;
    border: 1px solid var(--color-border);
    border-radius: 16px;
    background-color: var(--color-neutral-white);
    box-shadow: 0 0 10px rgb(0 0 0 / 10%);
  }

  // 브랜드 타이틀 — LoginPanel 과 동일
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

  // 로그인 폼 자리를 대체하는 처리 중 영역. 남는 세로 공간을 채워 중앙 정렬.
  &__status {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 20px;
  }

  // 처리 중 스피너 (primary 컬러 회전 링)
  &__spinner {
    width: 40px;
    height: 40px;
    border: 3px solid var(--color-neutral-gray-200);
    border-top-color: var(--color-primary-500);
    border-radius: 50%;
    animation: sso-login-spin 0.8s linear infinite;
  }
}

@keyframes sso-login-spin {
  to {
    transform: rotate(360deg);
  }
}

// 로그인 화면과 동일하게 좁은 화면에선 비주얼 숨김
@media (max-width: 960px) {
  .sso-login {
    justify-content: center;

    &__visual {
      display: none;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .sso-login__spinner {
    animation-duration: 2s;
  }
}
</style>
