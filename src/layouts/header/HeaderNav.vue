<template>
  <nav class="app-header__nav" aria-label="주요 메뉴">
    <AppDropdown
      v-for="item in navigationItems"
      :key="item.id"
      trigger="hover"
      placement="bottom-start"
      :hide-on-click="true"
      popper-class="app-header__nav-dropdown-popper"
    >
      <AppButton
        class="app-header__nav-item"
        :class="{
          'app-header__nav-item--active': isActiveItem(item),
        }"
        variant="ghost"
        size="xs"
        @click="handleMenuClick(item)"
      >
        <Typography variant="body-lg-b" color="inherit">
          {{ t(item.i18nCode) }}
        </Typography>
      </AppButton>

      <template v-if="item.children && item.children.length > 0" #dropdown>
        <div class="app-header__submenu">
          <div class="app-header__submenu-divider" aria-hidden="true" />
          <button
            v-for="child in item.children"
            :key="child.id"
            type="button"
            class="app-header__submenu-item"
            :class="{
              'app-header__submenu-item--active': isActiveItem(child),
            }"
            @click="handleMenuClick(child)"
          >
            <Typography as="span" variant="body-lg-sb" color="var(--color-neutral-gray-700)">
              {{ t(child.i18nCode) }}
            </Typography>
          </button>
        </div>
      </template>
    </AppDropdown>
  </nav>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import type { MenuTreeItem } from '@/apis/menus/menuApi'
import { AppButton, AppDropdown, Typography } from '@/components/app'
import { useMenuStore } from '@/stores/menu'
import { isMenuItemActive, resolveMenuItemPath } from '@/utils/menu'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const menuStore = useMenuStore()

const navigationItems = computed(() => menuStore.menuItems)

function isActiveItem(item: MenuTreeItem) {
  return isMenuItemActive(item, route.path)
}

async function handleMenuClick(item: MenuTreeItem) {
  const path = resolveMenuItemPath(item)

  if (!path) {
    return
  }

  await router.push(path)
}

onMounted(async () => {
  await menuStore.loadMenuTree()
})
</script>

<style scoped lang="scss">
:global(.app-header__nav-dropdown-popper.el-popper),
:global(.app-header__nav-dropdown-popper.el-popper.is-light) {
  background: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
}

.app-header {
  &__nav {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  &__nav-item {
    flex: 0 0 auto;
    height: 32px;
    min-width: max-content;
    padding: 0 12px;
    color: var(--color-secondary-navy-900);
    white-space: nowrap;
    border-color: transparent;
    background-color: var(--color-secondary-navy-200);
    border-radius: 8px;
    box-shadow: none;

    &:hover,
    &:active {
      background-color: var(--color-secondary-navy-300);
    }

    &--active,
    &--active:hover,
    &--active:active {
      color: var(--color-primary-500);
      background-color: var(--color-primary-100);
    }

    &:focus-visible {
      border-color: transparent;
      box-shadow: none;
      outline: none;
    }
  }

  &__submenu {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    width: max-content;
    max-width: 320px;
    padding-bottom: 8px;
    background-color: var(--color-neutral-white);
    border-right: 3px solid var(--color-primary-100);
    border-bottom: 3px solid var(--color-primary-100);
    border-left: 3px solid var(--color-primary-100);
    border-radius: 0 0 16px 16px;
  }

  &__submenu-divider {
    width: 100%;
    height: 3px;
    background-color: var(--color-primary-400);
  }

  &__submenu-item {
    display: flex;
    align-items: center;
    min-height: 48px;
    max-width: 100%;
    padding: 16px 24px;
    text-align: left;
    background-color: var(--color-neutral-white);
    border: 0;
    cursor: pointer;

    &:hover {
      background-color: var(--color-primary-100);
    }

    &--active {
      background-color: var(--color-primary-100);
    }
  }
}
</style>
