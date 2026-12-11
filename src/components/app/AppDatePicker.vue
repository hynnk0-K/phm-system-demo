<template>
  <div :class="fieldClassName" :style="fieldStyle">
    <span v-if="label" class="app-date-picker__label">{{ label }}</span>
    <el-date-picker
      :class="pickerClassName"
      :clearable="clearable"
      :disabled="disabled"
      :format="resolvedFormat"
      :model-value="modelValue"
      :placeholder="placeholder"
      :teleported="teleported"
      :type="type"
      :value-format="resolvedValueFormat"
      @update:model-value="handleUpdate"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type AppDatePickerSize = 'md' | 'sm'
type AppDatePickerType = 'date' | 'datetime'
type AppDatePickerValue = string

interface AppDatePickerProps {
  modelValue?: AppDatePickerValue
  label?: string
  size?: AppDatePickerSize
  type?: AppDatePickerType
  placeholder?: string
  disabled?: boolean
  clearable?: boolean
  fullWidth?: boolean
  width?: number | string
  teleported?: boolean
  format?: string
  valueFormat?: string
  error?: boolean
}

const props = withDefaults(defineProps<AppDatePickerProps>(), {
  modelValue: undefined,
  label: undefined,
  size: 'md',
  type: 'date',
  placeholder: '날짜 선택',
  disabled: false,
  clearable: true,
  fullWidth: false,
  width: undefined,
  teleported: true,
  format: undefined,
  valueFormat: undefined,
  error: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: AppDatePickerValue | undefined]
}>()

// type 에 따라 기본 표시/값 포맷을 정한다. 명시적으로 format 을 넘기면 그것을 우선한다.
const defaultFormat = computed(() =>
  props.type === 'datetime' ? 'YYYY.MM.DD HH:mm:ss' : 'YYYY.MM.DD',
)
const resolvedFormat = computed(() => props.format ?? defaultFormat.value)
const resolvedValueFormat = computed(() => props.valueFormat ?? defaultFormat.value)

const fieldClassName = computed(() => [
  'app-date-picker-field',
  `app-date-picker-field--${props.size}`,
  {
    'app-date-picker-field--full-width': props.fullWidth,
    'app-date-picker-field--disabled': props.disabled,
    'app-date-picker-field--error': props.error,
    'app-date-picker-field--with-label': Boolean(props.label),
  },
])

const pickerClassName = computed(() => [
  'app-date-picker',
  `app-date-picker--${props.size}`,
  {
    'app-date-picker--full-width': props.fullWidth,
    'app-date-picker--error': props.error,
    'app-date-picker--with-label': Boolean(props.label),
  },
])

const fieldStyle = computed(() => {
  if (props.fullWidth || props.width === undefined) {
    return undefined
  }

  return {
    width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  }
})

function handleUpdate(value: AppDatePickerValue | undefined): void {
  emit('update:modelValue', value)
}
</script>

<style scoped lang="scss">
.app-date-picker-field {
  position: relative;
  display: inline-flex;

  :deep(.app-date-picker) {
    width: 180px;
  }

  :deep(.el-input__wrapper) {
    width: 100%;
    padding: 0 8px;
    background: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
    box-shadow: none;
    transition: border-color 0.18s ease;
  }

  :deep(.el-input__inner) {
    color: var(--color-neutral-gray-700);
    background: transparent;
    -webkit-text-fill-color: var(--color-neutral-gray-700);
  }

  :deep(.el-input__inner::placeholder) {
    color: var(--color-neutral-gray-500);
  }

  :deep(.el-input__prefix) {
    order: 2;
    margin-left: 4px;
    color: var(--color-neutral-gray-700);
  }

  :deep(.el-input__prefix-inner > :last-child) {
    margin-right: 0;
  }

  :deep(.el-input__suffix) {
    margin-left: 4px;
  }

  :deep(.el-input__wrapper.is-focus),
  :deep(.el-input__wrapper:hover) {
    border-color: var(--color-primary-500);
    box-shadow: none;
  }
}

.app-date-picker-field--md {
  --el-component-size: 32px;

  :deep(.el-input__wrapper) {
    height: 32px;
  }

  :deep(.el-input__inner) {
    @include typography('body-md-m');
  }
}

.app-date-picker-field--sm {
  --el-component-size: 28px;

  :deep(.app-date-picker) {
    width: 160px;
  }

  :deep(.el-input__wrapper) {
    height: 28px;
    padding: 0 8px;
  }

  :deep(.el-input__inner) {
    line-height: 1;
    @include typography('label-md-m');
  }

  :deep(.el-input__prefix) {
    margin-left: 4px;
  }

  :deep(.el-input__suffix) {
    margin-left: 0;
  }
}

.app-date-picker-field--full-width {
  width: 100%;

  :deep(.app-date-picker) {
    width: 100%;
  }
}

.app-date-picker-field--disabled {
  .app-date-picker__label {
    color: var(--color-neutral-gray-500);
  }

  :deep(.el-input__wrapper) {
    background: var(--color-neutral-gray-200);
    border-color: var(--color-neutral-gray-300);
    cursor: not-allowed;
  }

  :deep(.el-input__inner),
  :deep(.el-input__inner::placeholder),
  :deep(.el-input__prefix),
  :deep(.el-input__suffix),
  :deep(.el-input__clear) {
    color: var(--color-neutral-gray-500);
    -webkit-text-fill-color: var(--color-neutral-gray-500);
    opacity: 1;
  }
}

.app-date-picker-field--disabled.app-date-picker-field--with-label {
  .app-date-picker__label {
    background-color: var(--color-neutral-gray-200);
    color: var(--color-neutral-gray-300);
  }

  :deep(.el-input__inner),
  :deep(.el-input__inner::placeholder),
  :deep(.el-input__prefix),
  :deep(.el-input__suffix),
  :deep(.el-input__clear) {
    color: var(--color-neutral-gray-300);
    -webkit-text-fill-color: var(--color-neutral-gray-300);
  }
}

.app-date-picker-field--error {
  :deep(.el-input__wrapper) {
    border-color: var(--color-system-red-500);
  }

  :deep(.el-input__inner),
  :deep(.el-input__inner::placeholder),
  :deep(.el-input__prefix),
  :deep(.el-input__suffix),
  :deep(.el-input__clear) {
    color: var(--color-system-red-500);
    -webkit-text-fill-color: var(--color-system-red-500);
  }
}

.app-date-picker__label {
  position: absolute;
  top: 0;
  left: 8px;
  z-index: 1;
  padding: 0 2px;
  transform: translateY(-50%);
  background-color: var(--color-neutral-white);
  border-radius: 4px;
  color: var(--color-neutral-gray-600);
  pointer-events: none;
  white-space: nowrap;
  line-height: 1;
  @include typography('body-xs-r');
}
</style>
