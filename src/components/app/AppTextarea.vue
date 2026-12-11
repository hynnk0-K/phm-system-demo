<template>
  <el-input
    class="app-textarea"
    :class="{ 'app-textarea--full-width': fullWidth, 'app-textarea--error': error }"
    :clearable="clearable"
    :disabled="disabled"
    :model-value="modelValue"
    :placeholder="placeholder"
    :readonly="readonly"
    :resize="resize"
    :rows="rows"
    type="textarea"
    @update:model-value="handleInput"
  />
</template>

<script setup lang="ts">
type AppTextareaResize = 'none' | 'both' | 'horizontal' | 'vertical'

withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    rows?: number
    resize?: AppTextareaResize
    disabled?: boolean
    readonly?: boolean
    clearable?: boolean
    fullWidth?: boolean
    error?: boolean
  }>(),
  {
    placeholder: '',
    rows: 3,
    resize: 'none',
    disabled: false,
    readonly: false,
    clearable: false,
    fullWidth: false,
    error: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

function handleInput(value: string): void {
  emit('update:modelValue', value)
}
</script>

<style scoped lang="scss">
.app-textarea {
  flex: 0 0 auto;
  width: 280px;

  :deep(.el-textarea__inner) {
    min-height: 80px;
    padding: 7px 8px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
    box-shadow: none;
    color: var(--color-neutral-gray-700);
    transition: border-color 0.18s ease;
    @include typography('label-md-m');
  }

  :deep(.el-textarea__inner::placeholder) {
    color: var(--color-neutral-gray-500);
  }

  :deep(.el-textarea__inner:focus),
  :deep(.el-textarea__inner:hover) {
    border-color: var(--color-primary-500);
    box-shadow: none;
  }

  :deep(.el-textarea__inner:disabled) {
    background-color: var(--color-neutral-gray-200);
    border-color: var(--color-neutral-gray-300);
    color: var(--color-neutral-gray-500);
    -webkit-text-fill-color: var(--color-neutral-gray-500);
    cursor: not-allowed;
  }
}

.app-textarea--full-width {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
}

.app-textarea--error {
  :deep(.el-textarea__inner) {
    border-color: var(--color-system-red-500);
    color: var(--color-system-red-500);
    -webkit-text-fill-color: var(--color-system-red-500);
  }

  :deep(.el-textarea__inner::placeholder) {
    color: var(--color-system-red-500);
  }
}
</style>
