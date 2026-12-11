<template>
  <div :class="['toast', `toast--${toast.variant}`]" role="alert">
    <div class="toast__content">
      <div class="toast__leading">
        <div class="toast__accent-bar" />
        <div :class="['toast__text-group', { 'toast__text-group--compact': !toast.text }]">
          <Typography as="strong" variant="label-lg-m" color="var(--color-neutral-black)">
            {{ toast.title }}
          </Typography>
          <Typography
            v-if="toast.text"
            as="span"
            class="toast__description"
            variant="body-sm-r"
            color="var(--color-neutral-gray-700)"
          >
            {{ toast.text }}
          </Typography>
        </div>
      </div>
      <button
        aria-label="토스트 닫기"
        class="toast__close-button"
        type="button"
        @click="emit('close')"
      >
        <Icon name="close" :size="20" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import Icon from '@/components/app/Icon.vue'
import Typography from '@/components/app/Typography.vue'
import type { ToastItem } from '@/utils/toast'

defineProps<{ toast: ToastItem }>()

const emit = defineEmits<{ close: [] }>()
</script>

<style scoped lang="scss">
.toast {
  width: min(396px, calc(100vw - 32px));
  padding: 20px;
  overflow: hidden;
  background-color: var(--color-neutral-white);
  border-radius: 16px;
  box-shadow: var(--shadow-sm);
}

.toast__content {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.toast__leading {
  display: flex;
  flex: 1 1 auto;
  align-self: stretch;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.toast__accent-bar {
  align-self: stretch;
  flex: 0 0 auto;
  width: 4px;
  border-radius: 4px;

  .toast--success & {
    background-color: var(--color-system-success-500);
  }

  .toast--error & {
    background-color: var(--color-system-red-500);
  }

  .toast--warning & {
    background-color: var(--color-system-warning-500);
  }

  .toast--info & {
    background-color: var(--color-system-info-500);
  }
}

.toast__text-group {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  min-height: 56px;
  padding: 4px 0;

  &--compact {
    min-height: 56px;
    justify-content: center;
    gap: 4px;
  }
}

.toast__description {
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.toast__close-button {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  color: var(--color-neutral-gray-500);
  background: transparent;
  border: 0;
  cursor: pointer;

  &:hover {
    color: var(--color-neutral-gray-700);
  }

  &:focus-visible {
    outline: 2px solid var(--color-neutral-gray-400);
    outline-offset: 2px;
    border-radius: 6px;
  }
}
</style>
