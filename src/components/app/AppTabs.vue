<script setup lang="ts">
type AppTabItem = {
  label: string
  name: string
  disabled?: boolean
}

type AppTabsVariant = 'line' | 'boxed'

interface AppTabsProps {
  modelValue: string
  items: AppTabItem[]
  variant?: AppTabsVariant
  stretch?: boolean
}

const props = withDefaults(defineProps<AppTabsProps>(), {
  variant: 'line',
  stretch: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

const handleTabChange = (value: string) => {
  emit('update:modelValue', value)
  emit('change', value)
}
</script>

<template>
  <el-tabs
    :model-value="modelValue"
    :stretch="stretch"
    class="app-tabs"
    :class="`app-tabs--${props.variant}`"
    @update:model-value="handleTabChange"
  >
    <el-tab-pane
      v-for="item in props.items"
      :key="item.name"
      :disabled="item.disabled"
      :label="item.label"
      :name="item.name"
    >
      <slot :name="item.name" />
    </el-tab-pane>
  </el-tabs>
</template>

<style scoped lang="scss">
.app-tabs {
  --el-tabs-header-height: 30px;

  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;

  :deep(.el-tabs__header) {
    margin: 0;
  }

  :deep(.el-tabs__nav-wrap) {
    padding: 0;
  }

  :deep(.el-tabs__nav-wrap::after) {
    background-color: var(--color-neutral-gray-300);
  }

  :deep(.el-tabs__nav) {
    gap: 8px;
    border: 0;
  }

  :deep(.el-tabs__item) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 30px;
    padding: 8px 12px !important;
    color: var(--color-neutral-gray-400);
    font-size: 12px;
    font-weight: 400;
    line-height: 1;
    border-bottom: 2px solid transparent;
    box-sizing: border-box;
  }

  :deep(.el-tabs__item.is-active) {
    color: var(--color-primary-500);
    font-weight: 700;
    border-bottom-color: var(--color-primary-500);
  }

  :deep(.el-tabs__active-bar) {
    display: none;
  }

  :deep(.el-tabs__content) {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

  :deep(.el-tab-pane) {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

  &--boxed {
    --el-tabs-header-height: 35px;

    :deep(.el-tabs__nav-wrap::after) {
      height: 1px;
      background-color: var(--color-neutral-gray-250);
    }

    :deep(.el-tabs__nav) {
      gap: 0;
    }

    :deep(.el-tabs__item) {
      height: 35px;
      padding: 10px 16px !important;
      color: var(--color-neutral-gray-500);
      font-weight: 500;
      border-top: 1px solid var(--color-neutral-gray-250);
      border-right: 0.5px solid var(--color-neutral-gray-250);
      border-bottom: 1px solid var(--color-neutral-gray-250);
      border-left: 0.5px solid var(--color-neutral-gray-250);
      line-height: 1;

      &:first-child {
        border-left-width: 1px;
        border-top-left-radius: 6px;
      }

      &:last-child {
        border-right-width: 1px;
        border-top-right-radius: 6px;
      }
    }

    :deep(.el-tabs__item.is-active) {
      color: var(--color-primary-500);
      font-weight: 600;
      border-bottom-color: var(--color-neutral-white);
    }

    :deep(.el-tabs__content) {
      padding-top: 16px;
    }
  }
}
</style>
