<template>
  <div class="app-header__user-area">
    <AppDivider direction="vertical" height="24" color="var(--color-neutral-gray-400)" />

    <AppDropdown
      placement="bottom-end"
      :hide-on-click="false"
      :visible="isUserDropdownVisible"
      :width="dropdownWidth"
      @visible-change="handleUserDropdownVisibleChange"
    >
      <AppButton
        variant="ghost"
        size="md"
        class="app-header__user-button"
        aria-haspopup="menu"
        aria-label="사용자 메뉴 열기"
      >
        <div class="app-header__user-button-content">
          <span class="app-header__user-icon" aria-hidden="true">
            <Icon name="person" size="sm" color="var(--color-neutral-white)" />
          </span>
          <Typography as="span" variant="body-lg-b">{{ userName }}</Typography>
        </div>
      </AppButton>

      <template #dropdown>
        <div v-if="userDropdownView === 'menu'" class="app-header__user-dropdown-panel">
          <div class="app-header__user-dropdown-header">
            <div class="app-header__user-dropdown-header-text">
              <Typography
                variant="body-sm-sb"
                color="var(--color-neutral-gray-500)"
                line-height="11px"
              >
                {{ userLocationName }}
              </Typography>
              <div class="app-header__user-dropdown-header-profile">
                <Typography variant="title-sm" color="var(--color-neutral-black)" :line-height="20">
                  {{ userName }}
                </Typography>
                <Typography
                  variant="label-md-m"
                  color="var(--color-neutral-gray-700)"
                  :line-height="16"
                >
                  {{ userDepartmentName }}
                </Typography>
              </div>
            </div>
          </div>

          <AppDivider color="var(--color-neutral-gray-300)" />

          <div class="app-header__user-menu" role="menu">
            <AppDropdownItem
              v-for="item in userMenuActions"
              :key="item.command"
              class="app-header__user-menu-item"
              :highlighted="item.highlighted"
              role="menuitem"
              @click="handleUserMenuCommand(item.command)"
            >
              {{ item.label }}
            </AppDropdownItem>
          </div>
        </div>

        <HeaderMyPage
          v-else-if="userDropdownView === 'my-page'"
          :user-name="userName"
          :department-name="userDepartmentName"
          @back="closeMyPage"
        />

        <HeaderLanguagePanel v-else @back="closeMyPage" />
      </template>
    </AppDropdown>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { logout } from '@/apis/auth/authApi'
import {
  AppButton,
  AppDivider,
  AppDropdown,
  AppDropdownItem,
  Icon,
  Typography,
} from '@/components/app'
import { useAuthStore } from '@/stores/auth'

import HeaderLanguagePanel from './HeaderLanguagePanel.vue'
import HeaderMyPage from './my-page/HeaderMyPage.vue'

const authStore = useAuthStore()
const router = useRouter()
const { t, locale } = useI18n()

type UserMenuActionKey = 'my-page' | 'open-language' | 'logout'
type UserDropdownView = 'menu' | 'my-page' | 'language'

type UserMenuAction = {
  command: UserMenuActionKey
  label: string
  divided?: boolean
  highlighted?: boolean
}

const userMenuActions = computed<UserMenuAction[]>(() => [
  { command: 'my-page', label: t('HEADER.MYPAGE') },
  // 언어 변경 hide 처리
  // { command: 'open-language', label: t('HEADER.CHANGE_LANGUAGE') },
  { command: 'logout', label: t('HEADER.LOGOUT') },
])

const userName = computed(() => authStore.userName)
// 공장명은 /me의 다국어 필드를 현재 언어에 맞춰 표시한다.
const userLocationName = computed(
  () => (locale.value === 'en' ? authStore.user?.plantNameEn : authStore.user?.plantNameKo) ?? '',
)
const userDepartmentName = computed(() => authStore.user?.deptNm ?? '')
const dropdownWidth = computed(() => {
  if (userDropdownView.value === 'menu') {
    return 240
  }

  if (userDropdownView.value === 'language') {
    return 280
  }

  return 320
})

const isUserDropdownVisible = ref(false)
const userDropdownView = ref<UserDropdownView>('menu')

function handleUserDropdownVisibleChange(visible: boolean): void {
  isUserDropdownVisible.value = visible

  if (!visible) {
    userDropdownView.value = 'menu'
  }
}

function openMyPage(): void {
  userDropdownView.value = 'my-page'
}

function closeMyPage(): void {
  userDropdownView.value = 'menu'
}

async function handleLogout() {
  let ssoLogoutUrl: string | null | undefined

  try {
    const response = await logout()
    ssoLogoutUrl = response.data?.ssoLogoutUrl
  } catch (error) {
    // 서버 로그아웃 실패와 무관하게 로컬 세션은 정리하고 로그인으로 보낸다. 원인만 남긴다.
    console.error(error)
  } finally {
    authStore.clearAuth()

    if (ssoLogoutUrl) {
      // SSO 세션까지 로그아웃해야 재접속 시 SSO 토큰으로 자동 재로그인되지 않는다.
      window.location.href = ssoLogoutUrl
    } else {
      await router.push({ name: 'login' })
    }
  }
}

function openLanguagePanel() {
  userDropdownView.value = 'language'
}

async function handleUserMenuCommand(command: string | number) {
  if (command === 'my-page') {
    openMyPage()
    return
  }

  if (command === 'open-language') {
    openLanguagePanel()
    return
  }

  if (command === 'logout') {
    await handleLogout()
  }
}
</script>

<style scoped lang="scss">
.app-header {
  &__user-area {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
    height: 100%;
  }

  &__user-button {
    height: 40px;
    min-height: 40px;
    padding: 8px;
    border-radius: 6px;
  }

  &__user-button-content {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__user-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    background-color: var(--color-primary-500);
    border-radius: 999px;
    flex-shrink: 0;
  }

  &__user-dropdown-panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    padding: 16px 8px;
  }

  &__user-dropdown-header {
    width: 100%;
    display: flex;
    min-height: 55px;
    padding: 0 8px;
    align-items: center;
    background: transparent;
    text-align: left;
  }

  &__user-dropdown-header-text {
    width: 162px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    white-space: nowrap;
  }

  &__user-dropdown-header-profile {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  &__user-menu {
    display: flex;
    flex-direction: column;
    row-gap: 4px;
    width: 100%;
    border-radius: 8px;
  }

  &__user-menu-item {
    height: 32px;
  }
}
</style>
