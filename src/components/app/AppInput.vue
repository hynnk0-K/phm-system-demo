<template>
  <div :class="fieldClassName" :style="fieldStyle">
    <span v-if="label" class="app-input__label">{{ label }}</span>
    <el-input
      :class="inputClassName"
      :clearable="clearable"
      :disabled="disabled"
      :model-value="modelValue"
      :placeholder="placeholder"
      :readonly="readonly"
      :show-password="showPassword"
      :type="type"
      @update:model-value="handleInput"
    >
      <template v-if="$slots.prefix" #prefix>
        <slot name="prefix" />
      </template>

      <template v-if="$slots.suffix" #suffix>
        <slot name="suffix" />
      </template>
    </el-input>
    <Transition name="app-input-error">
      <Typography
        v-if="shouldShowErrorMessage"
        class="app-input__error-message"
        as="p"
        variant="body-xs-r"
        color="var(--color-system-red-500)"
        line-height="12px"
      >
        {{ errorMessage }}
      </Typography>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import Typography from './Typography.vue'

type AppInputSize = 'lg' | 'md' | 'sm'
type AppInputType = 'text' | 'password' | 'email' | 'number' | 'tel' | 'url'

interface AppInputProps {
  modelValue: string
  label?: string
  type?: AppInputType
  size?: AppInputSize
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  clearable?: boolean
  showPassword?: boolean
  fullWidth?: boolean
  width?: number | string
  error?: boolean
  errorMessage?: string
}

const props = withDefaults(defineProps<AppInputProps>(), {
  label: undefined,
  type: 'text',
  size: 'md',
  placeholder: '',
  disabled: false,
  readonly: false,
  clearable: true,
  showPassword: false,
  fullWidth: false,
  width: undefined,
  error: false,
  errorMessage: '입력 불가 텍스트가 있습니다',
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const fieldClassName = computed(() => [
  'app-input-field',
  {
    'app-input-field--full-width': props.fullWidth,
    'app-input-field--disabled': props.disabled,
    'app-input-field--with-label': Boolean(props.label),
  },
])

const inputClassName = computed(() => [
  'app-input',
  `app-input--${props.size}`,
  {
    'app-input--full-width': props.fullWidth,
    'app-input--error': props.error,
    'app-input--with-label': Boolean(props.label),
  },
])

const shouldShowErrorMessage = computed(() => props.error && props.errorMessage.length > 0)

const fieldStyle = computed(() => {
  if (props.fullWidth) {
    return undefined
  }

  if (props.width !== undefined) {
    return {
      width: typeof props.width === 'number' ? `${props.width}px` : props.width,
    }
  }

  return {
    width: props.size === 'lg' ? '412px' : '280px',
  }
})

const handleInput = (value: string) => {
  emit('update:modelValue', value)
}
</script>

<style scoped lang="scss">
.app-input-field {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
}

.app-input-field--lg {
  border-radius: 16px;
}

.app-input-field--full-width {
  width: 100%;
}

.app-input-field--disabled {
  .app-input__label {
    color: var(--color-neutral-gray-500);
  }
}

.app-input-field--disabled.app-input-field--with-label {
  .app-input__label {
    background-color: var(--color-neutral-gray-200);
    color: var(--color-neutral-gray-300);
  }
}

.app-input__label {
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

.app-input__error-message {
  align-self: flex-start;
  white-space: nowrap;
  margin-top: 2px;
}

.app-input-error-enter-active,
.app-input-error-leave-active {
  overflow: hidden;
  transition:
    opacity 0.18s ease,
    transform 0.18s ease,
    max-height 0.18s ease,
    margin-top 0.18s ease;
}

.app-input-error-enter-from,
.app-input-error-leave-to {
  max-height: 0;
  margin-top: 0;
  opacity: 0;
  transform: translateY(-4px);
}

.app-input-error-enter-to,
.app-input-error-leave-from {
  max-height: 12px;
  margin-top: 2px;
  opacity: 1;
  transform: translateY(0);
}

.app-input {
  width: 100%;

  :deep(.el-input__wrapper) {
    padding: 0 8px;
    background: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    box-shadow: none;
    transition: border-color 0.18s ease;
  }

  :deep(.el-input__inner) {
    color: var(--color-neutral-gray-700);
    background: transparent;
    line-height: 1;
  }

  :deep(.el-input__inner::placeholder) {
    color: var(--color-neutral-gray-500);
  }

  :deep(.el-input__prefix),
  :deep(.el-input__suffix),
  :deep(.el-input__clear),
  :deep(.el-input__password) {
    color: var(--color-neutral-gray-700);
  }

  :deep(.el-input__wrapper.is-focus) {
    border-color: var(--color-primary-500);
    box-shadow: none;
  }

  &.is-disabled {
    :deep(.el-input__wrapper) {
      background: var(--color-neutral-gray-200);
      border-color: var(--color-neutral-gray-300);
      cursor: not-allowed;
    }

    :deep(.el-input__inner),
    :deep(.el-input__inner::placeholder),
    :deep(.el-input__prefix),
    :deep(.el-input__suffix),
    :deep(.el-input__clear),
    :deep(.el-input__password) {
      color: var(--color-neutral-gray-500);
      -webkit-text-fill-color: var(--color-neutral-gray-500);
      opacity: 1;
    }
  }

  &.is-disabled.app-input--with-label {
    :deep(.el-input__inner),
    :deep(.el-input__inner::placeholder),
    :deep(.el-input__prefix),
    :deep(.el-input__suffix),
    :deep(.el-input__clear),
    :deep(.el-input__password) {
      color: var(--color-neutral-gray-300);
      -webkit-text-fill-color: var(--color-neutral-gray-300);
    }
  }
}

.app-input--error {
  :deep(.el-input__wrapper) {
    border-color: var(--color-system-red-500);
  }

  :deep(.el-input__inner),
  :deep(.el-input__inner::placeholder),
  :deep(.el-input__prefix),
  :deep(.el-input__suffix),
  :deep(.el-input__clear),
  :deep(.el-input__password) {
    color: var(--color-system-red-500);
    -webkit-text-fill-color: var(--color-system-red-500);
  }
}

.app-input--lg {
  :deep(.el-input__wrapper) {
    min-height: 60px;
    border-radius: 16px;
    padding: 0 16px;
  }

  :deep(.el-input__inner) {
    @include typography('label-lg-r');
  }
}

.app-input--md {
  :deep(.el-input__wrapper) {
    min-height: 32px;
    border-radius: 8px;
  }

  :deep(.el-input__inner) {
    @include typography('body-md-m');
  }
}

.app-input--sm {
  :deep(.el-input__wrapper) {
    height: 28px;
    border-radius: 8px;
  }

  :deep(.el-input__inner) {
    @include typography('body-md-m');
  }
}

.app-input--full-width {
  width: 100%;
}
</style>
