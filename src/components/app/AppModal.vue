<template>
  <el-dialog
    class="app-modal"
    :class="{
      'app-modal--headerless': !hasHeader,
      'app-modal--footerless': !hasFooter,
    }"
    :model-value="modelValue"
    :width="width"
    :show-close="false"
    :close-on-click-modal="closeOnClickModal"
    append-to-body
    align-center
    @open="emit('open')"
    @closed="emit('closed')"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <div class="app-modal__header">
        <slot name="header">
          <Typography variant="body-md-sb" color="var(--color-neutral-black)" line-height="1">
            {{ title }}
          </Typography>
        </slot>
        <button type="button" class="app-modal__close" :aria-label="closeLabel" @click="close">
          <Icon name="close" :size="24" color="var(--color-neutral-gray-500)" />
        </button>
      </div>
    </template>

    <div class="app-modal__body" :class="{ 'app-modal__body--headerless': !hasHeader }">
      <slot />
    </div>

    <template v-if="hasFooter" #footer>
      <div class="app-modal__footer">
        <slot name="footer" :close="close" :confirm="confirm">
          <AppButton
            v-if="showCancel"
            class="app-modal__button"
            variant="line"
            size="md"
            :disabled="cancelDisabled || loading"
            @click="close"
          >
            {{ cancelLabel }}
          </AppButton>
          <AppButton
            v-if="showConfirm"
            class="app-modal__button"
            size="md"
            :loading="loading"
            :disabled="confirmDisabled"
            @click="confirm"
          >
            {{ confirmLabel }}
          </AppButton>
        </slot>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'

import AppButton from './AppButton.vue'
import Icon from './Icon.vue'
import Typography from './Typography.vue'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    width?: string | number
    closeLabel?: string
    closeOnClickModal?: boolean
    cancelLabel?: string
    confirmLabel?: string
    showCancel?: boolean
    showConfirm?: boolean
    cancelDisabled?: boolean
    confirmDisabled?: boolean
    loading?: boolean
  }>(),
  {
    title: '',
    width: '640px',
    closeLabel: '모달 닫기',
    closeOnClickModal: true,
    cancelLabel: '취소',
    confirmLabel: '확인',
    showCancel: true,
    showConfirm: true,
    cancelDisabled: false,
    confirmDisabled: false,
    loading: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
  open: []
  closed: []
}>()

const slots = useSlots()

const hasHeader = computed(() => Boolean(slots.header || props.title))
const hasFooter = computed(() => Boolean(slots.footer || props.showCancel || props.showConfirm))

function close(): void {
  emit('update:modelValue', false)
}

function confirm(): void {
  emit('confirm')
}
</script>

<style scoped lang="scss">
:global(.app-modal) {
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 32px);
  max-width: calc(100vw - 32px);
  padding: 0;
  overflow: hidden;
  border-radius: 16px;
  background-color: var(--color-neutral-white);
  box-shadow: 0 0 20px rgb(0 0 0 / 20%);
}

:global(.app-modal .el-dialog__header) {
  padding: 0;
  margin: 0;
}

:global(.app-modal.app-modal--headerless .el-dialog__header) {
  display: none;
}

:global(.app-modal .el-dialog__body) {
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  padding: 0;
}

:global(.app-modal .el-dialog__footer) {
  padding: 0;
}

:global(.app-modal .el-dialog__headerbtn) {
  display: none;
}

:global(.app-modal .app-modal__button.app-button--md) {
  height: 36px;
}

.app-modal {
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 24px;
    width: 100%;
    padding: 16px 16px 8px;
    border-bottom: 1px solid var(--color-border);
  }

  &__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    padding: 0;
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  &__body {
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    padding: 16px;

    &--headerless {
      display: flex;
      align-items: center;
      justify-content: center;
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    width: 100%;
    padding: 0 16px 16px;
  }

  &__button {
    height: 36px;
  }

  &--headerless {
    .app-modal__footer {
      justify-content: center;
    }
  }

  &--footerless {
    .app-modal__body {
      padding-bottom: 0;
    }
  }
}
</style>
