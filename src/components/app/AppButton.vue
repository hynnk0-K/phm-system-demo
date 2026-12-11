<template>
  <el-button
    :class="buttonClassName"
    :circle="circle"
    :disabled="disabled"
    :loading="loading"
    :native-type="nativeType"
    :style="buttonStyle"
  >
    <slot />
  </el-button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type AppButtonVariant = 'fill' | 'line' | 'ghost' | 'text' | 'wide'
type AppButtonSize = 'xl' | 'md' | 'sm' | 'xs'
type AppButtonNativeType = 'button' | 'submit' | 'reset'
type AppButtonTone = 'primary' | 'secondary' | 'danger'

const appButtonToneColors: Record<AppButtonTone, string> = {
  primary: 'var(--color-primary-500)',
  secondary: 'var(--color-secondary-navy-800)',
  danger: 'var(--color-system-red-500)',
}

interface AppButtonProps {
  variant?: AppButtonVariant
  size?: AppButtonSize
  tone?: AppButtonTone
  nativeType?: AppButtonNativeType
  circle?: boolean
  icon?: boolean
  disabled?: boolean
  loading?: boolean
  color?: string
  width?: number
  fullWidth?: boolean
}

const props = withDefaults(defineProps<AppButtonProps>(), {
  variant: 'fill',
  size: 'md',
  tone: undefined,
  nativeType: 'button',
  circle: false,
  icon: false,
  disabled: false,
  loading: false,
  color: undefined,
  width: undefined,
  fullWidth: false,
})

const buttonClassName = computed(() => [
  'app-button',
  `app-button--${props.variant}`,
  `app-button--${props.size}`,
  {
    'app-button--circle': props.circle,
    'app-button--icon': props.icon,
  },
])

const buttonStyle = computed(() => {
  const resolvedColor = props.color ?? (props.tone ? appButtonToneColors[props.tone] : undefined)

  if (!resolvedColor && props.width === undefined && !props.fullWidth) {
    return undefined
  }

  const resolvedWidth = props.fullWidth
    ? '100%'
    : props.width !== undefined
      ? `${props.width}px`
      : undefined

  return {
    '--app-button-fill-color': resolvedColor,
    '--app-button-fill-hover-color': resolvedColor,
    '--app-button-fill-active-color': resolvedColor,
    '--app-button-line-text-default': resolvedColor,
    '--app-button-line-border-default': resolvedColor,
    '--app-button-line-text-interaction': resolvedColor,
    '--app-button-line-border-interaction': resolvedColor,
    '--app-button-ghost-text-default': resolvedColor,
    '--app-button-ghost-text-interaction': resolvedColor,
    '--app-button-text-color': resolvedColor,
    ...(resolvedWidth
      ? {
          width: resolvedWidth,
          minWidth: resolvedWidth,
          ...(props.circle || props.icon ? { height: resolvedWidth } : {}),
        }
      : {}),
  }
})
</script>

<style scoped lang="scss">
.app-button {
  --app-button-fill-color: var(--color-primary-500);
  --app-button-fill-hover-color: var(--color-secondary-navy-800);
  --app-button-fill-active-color: var(--color-secondary-navy-900);
  --app-button-line-text-default: var(--color-neutral-gray-700);
  --app-button-line-border-default: var(--color-neutral-gray-400);
  --app-button-line-text-interaction: var(--color-primary-500);
  --app-button-line-border-interaction: var(--color-primary-500);
  --app-button-ghost-text-default: var(--color-neutral-gray-700);
  --app-button-ghost-text-interaction: var(--color-neutral-gray-700);
  --app-button-ghost-bg-interaction: var(--color-neutral-gray-250);
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-family: inherit;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;

  :deep(.el-button__text) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
  }

  &.is-disabled {
    cursor: not-allowed;
  }
}

.app-button--fill,
.app-button--line,
.app-button--ghost,
.app-button--text,
.app-button--wide {
  border-style: solid;
}

.app-button--fill {
  color: var(--color-neutral-white);
  background-color: var(--app-button-fill-color);
  border-color: var(--app-button-fill-color);

  &:not(.is-disabled):hover {
    background-color: var(--app-button-fill-hover-color);
    border-color: var(--app-button-fill-hover-color);
  }

  &:not(.is-disabled):active {
    background-color: var(--app-button-fill-active-color);
    border-color: var(--app-button-fill-active-color);
  }

  &.is-disabled {
    color: var(--color-neutral-white);
    background-color: var(--color-neutral-gray-350);
    border-color: var(--color-neutral-gray-350);
  }
}

.app-button--line,
.app-button--wide {
  color: var(--app-button-line-text-default);
  background-color: var(--color-neutral-white);
  border-color: var(--app-button-line-border-default);

  &:not(.is-disabled):hover {
    color: var(--app-button-line-text-interaction);
    border-color: var(--app-button-line-border-interaction);
  }

  &:not(.is-disabled):active {
    color: var(--app-button-line-text-interaction);
    border-color: var(--app-button-line-border-interaction);
  }

  &.is-disabled {
    color: var(--color-neutral-gray-350);
    border-color: var(--color-neutral-gray-350);
  }
}

.app-button--ghost {
  color: var(--app-button-ghost-text-default);
  background-color: transparent;
  border-color: transparent;

  &:not(.is-disabled):hover {
    color: var(--app-button-ghost-text-interaction);
    background-color: var(--app-button-ghost-bg-interaction);
    border-color: transparent;
  }

  &:not(.is-disabled):active {
    color: var(--app-button-ghost-text-interaction);
    background-color: var(--app-button-ghost-bg-interaction);
    border-color: transparent;
  }

  &.is-disabled {
    color: var(--color-neutral-gray-350);
    background-color: transparent;
    border-color: transparent;
  }
}

.app-button--text {
  color: var(--app-button-text-color, var(--color-neutral-gray-400));
  background-color: transparent;
  border-color: transparent;
  border-radius: 0;

  &:not(.is-disabled):hover,
  &:not(.is-disabled):active {
    color: var(--app-button-text-color, var(--color-primary-500));
    background-color: transparent;
    border-color: transparent;
  }

  &.is-disabled {
    color: var(--color-neutral-gray-350);
    background-color: transparent;
    border-color: transparent;
  }
}

.app-button--xs,
.app-button--sm,
.app-button--wide.app-button--sm {
  height: 32px;
  padding: 0 16px;
  border-radius: 6px;
}

.app-button--xs {
  padding: 0 8px;

  :deep(.el-button__text) {
    @include typography('body-xs-b');
  }
}

.app-button--sm,
.app-button--wide.app-button--sm {
  :deep(.el-button__text) {
    font-size: 13px;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0;
  }
}

.app-button--md {
  height: 38px;
  padding: 0 16px;
  border-radius: 6px;

  :deep(.el-button__text) {
    @include typography('label-lg-sb');
  }
}

.app-button--xl {
  width: 100%;
  max-width: 470px;
  height: 60px;
  padding: 0 16px;
  border-radius: 8px;

  :deep(.el-button__text) {
    font-size: 22px;
    font-weight: 700;
    line-height: 28px;
    letter-spacing: 0;
  }
}

.app-button--wide {
  width: 100%;
}

.app-button--text.app-button--xs,
.app-button--text.app-button--sm,
.app-button--text.app-button--md {
  height: 16px;
  min-height: 16px;
  padding: 0;

  :deep(.el-button__text) {
    @include typography('label-md-r');
    line-height: 16px;
  }
}

.app-button--circle {
  padding: 0;
  border-radius: 999px;

  &.app-button--xs,
  &.app-button--sm,
  &.app-button--wide.app-button--sm {
    width: 32px;
    min-width: 32px;
    height: 32px;
  }

  &.app-button--md {
    width: 38px;
    min-width: 38px;
    height: 38px;
  }

  &.app-button--xl {
    width: 60px;
    min-width: 60px;
    height: 60px;
  }
}

.app-button--icon {
  padding: 0;

  &.app-button--xs,
  &.app-button--sm,
  &.app-button--wide.app-button--sm {
    width: 32px;
    min-width: 32px;
    height: 32px;
  }

  &.app-button--md {
    width: 38px;
    min-width: 38px;
    height: 38px;
  }

  &.app-button--xl {
    width: 60px;
    min-width: 60px;
    height: 60px;
  }
}
</style>
