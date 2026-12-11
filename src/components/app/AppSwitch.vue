<template>
  <span class="app-switch-field" :class="{ 'app-switch-field--with-labels': showLabels }">
    <Typography
      v-if="showLabels"
      variant="label-md-m"
      :color="inactiveLabelColor"
      line-height="1"
      nowrap
    >
      {{ inactiveLabel }}
    </Typography>

    <el-switch
      class="app-switch"
      :model-value="modelValue"
      :disabled="disabled"
      :aria-label="ariaLabel"
      @update:model-value="handleUpdate"
      @change="handleChange"
    />

    <Typography
      v-if="showLabels"
      variant="label-md-sb"
      :color="activeLabelColor"
      line-height="1"
      nowrap
    >
      {{ activeLabel }}
    </Typography>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import Typography from './Typography.vue'

type AppSwitchValue = boolean | string | number

interface AppSwitchProps {
  modelValue?: boolean
  disabled?: boolean
  ariaLabel?: string
  showLabels?: boolean
  inactiveLabel?: string
  activeLabel?: string
}

const props = withDefaults(defineProps<AppSwitchProps>(), {
  modelValue: false,
  disabled: false,
  ariaLabel: undefined,
  showLabels: false,
  inactiveLabel: '미사용',
  activeLabel: '사용',
})

const emit = defineEmits<{
  'update:modelValue': [checked: boolean]
  change: [checked: boolean]
}>()

const inactiveLabelColor = computed(() => 'var(--color-neutral-gray-700)')
const activeLabelColor = computed(() =>
  props.modelValue ? 'var(--color-primary-500)' : 'var(--color-neutral-gray-700)',
)

function toChecked(value: AppSwitchValue): boolean {
  return value === true
}

function handleUpdate(value: AppSwitchValue): void {
  emit('update:modelValue', toChecked(value))
}

function handleChange(value: AppSwitchValue): void {
  emit('change', toChecked(value))
}
</script>

<style scoped lang="scss">
.app-switch-field {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;

  &--with-labels {
    gap: 8px;
  }
}

.app-switch {
  --el-switch-on-color: var(--color-primary-500);
  --el-switch-off-color: var(--color-neutral-gray-400);
  display: inline-flex;
  width: 52px;
  height: 24px;

  :deep(.el-switch__core) {
    width: 52px;
    min-width: 52px;
    height: 24px;
    border: 0;
    border-radius: 50px;
  }

  :deep(.el-switch__action) {
    left: 2px;
    width: 20px;
    height: 20px;
    box-shadow: 0 1px 2px rgb(0 0 0 / 18%);
  }

  &.is-checked {
    :deep(.el-switch__action) {
      left: calc(100% - 22px);
    }
  }
}
</style>
