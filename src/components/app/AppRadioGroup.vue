<template>
  <el-radio-group
    class="app-radio-group"
    :class="`app-radio-group--${size}`"
    :model-value="modelValue"
    :disabled="disabled"
    @update:model-value="handleUpdate"
    @change="handleChange"
  >
    <el-radio
      v-for="option in options"
      :key="`${option.value}`"
      class="app-radio-group__item"
      :label="option.value"
      :disabled="option.disabled"
    >
      {{ option.label }}
    </el-radio>
  </el-radio-group>
</template>

<script setup lang="ts">
type AppRadioGroupSize = 'sm'
type AppRadioGroupValue = string | number | boolean

export interface AppRadioOption {
  label: string
  value: AppRadioGroupValue
  disabled?: boolean
}

withDefaults(
  defineProps<{
    modelValue?: AppRadioGroupValue
    options?: AppRadioOption[]
    size?: AppRadioGroupSize
    disabled?: boolean
  }>(),
  {
    modelValue: undefined,
    options: () => [],
    size: 'sm',
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: AppRadioGroupValue]
  change: [value: AppRadioGroupValue]
}>()

function handleUpdate(value: AppRadioGroupValue): void {
  emit('update:modelValue', value)
}

function handleChange(value: string | number | boolean | undefined): void {
  if (value !== undefined) {
    emit('change', value)
  }
}
</script>

<style scoped lang="scss">
.app-radio-group {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  min-width: 0;

  :deep(.el-radio) {
    margin: 0;
  }
}

.app-radio-group--sm {
  min-height: 20px;

  .app-radio-group__item {
    height: 20px;

    :deep(.el-radio__input) {
      display: inline-flex;
      align-items: center;
      width: 14px;
      height: 14px;
    }

    :deep(.el-radio__inner) {
      width: 14px;
      height: 14px;
      border-color: var(--color-neutral-gray-300);
    }

    :deep(.el-radio__inner::after) {
      width: 6px;
      height: 6px;
    }

    :deep(.el-radio__label) {
      padding-left: 8px;
      color: var(--color-neutral-gray-700);
      white-space: nowrap;
      @include typography('label-lg-m');
    }
  }
}
</style>
