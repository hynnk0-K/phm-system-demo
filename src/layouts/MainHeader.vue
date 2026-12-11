<template>
  <header class="app-header">
    <div class="app-header__left">
      <AppDropdown
        v-model:visible="isHomeMenuVisible"
        trigger="hover"
        placement="bottom-start"
        :width="72"
      >
        <AppButton
          class="app-header__home-trigger"
          variant="ghost"
          size="xs"
          icon
          :width="40"
          aria-label="홈 메뉴 열기"
        >
          <Icon name="apps" :size="24" />
        </AppButton>

        <template #dropdown>
          <div class="app-header__home-menu" role="menu">
            <RouterLink
              class="app-header__home-item"
              role="menuitem"
              to="/"
              @click="isHomeMenuVisible = false"
            >
              <span class="app-header__home-content">
                <Icon name="home" :size="24" color="var(--color-primary-500)" />
                <Typography as="span" variant="body-sm-m" color="var(--color-primary-500)">
                  Home
                </Typography>
              </span>
            </RouterLink>
          </div>
        </template>
      </AppDropdown>

      <div class="app-header__brand">
        <RouterLink class="app-header__logo-link" to="/" aria-label="홈으로 이동">
          <img class="app-header__logo" src="@/assets/logo.svg" alt="PHM" />
        </RouterLink>

        <Typography variant="body-lg-b">PHM</Typography>
      </div>
    </div>

    <div class="app-header__right">
      <HeaderTools />
      <HeaderUser />
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'

import { AppButton, AppDropdown, Icon, Typography } from '@/components/app'

import HeaderTools from './header/HeaderTools.vue'
import HeaderUser from './header/HeaderUser.vue'

const isHomeMenuVisible = ref(false)
</script>

<style scoped lang="scss">
.app-header {
  display: flex;
  flex: 0 0 64px;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 64px;
  min-height: 64px;
  max-height: 64px;
  padding: 0 16px;
  background-color: var(--color-secondary-navy-200);

  &__left,
  &__right {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  &__left {
    flex: 1 1 auto;
    gap: 0;
    height: 100%;
  }

  &__right {
    flex: 0 0 auto;
    gap: 8px;
    height: 100%;
    justify-content: flex-end;
  }

  &__brand {
    display: flex;
    align-items: center;
    gap: 40px;
    min-width: 0;
    height: 100%;
    padding: 14px 16px;
  }

  // 홈 메뉴 트리거(apps 아이콘): 클릭/포커스 시 생기는 아웃라인 제거
  &__home-trigger {
    &:focus,
    &:focus-visible {
      outline: none;
      box-shadow: none;
    }
  }

  &__home-menu {
    display: flex;
    justify-content: center;
    padding: 8px;
  }

  &__home-item {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    box-sizing: border-box;
    padding: 0;
    border-radius: 8px;
    color: var(--color-primary-500);
    text-decoration: none;
    background-color: var(--color-primary-100);

    &:hover,
    &:focus-visible {
      background-color: var(--color-primary-100);
    }
  }

  &__home-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  &__logo-link {
    display: flex;
    align-items: center;
    line-height: 0;
    text-decoration: none;
    color: inherit;
  }

  &__logo {
    display: block;
    width: 146px;
    height: 20px;
    object-fit: contain;
  }
}
</style>
