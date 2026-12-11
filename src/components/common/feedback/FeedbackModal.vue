<template>
  <AppModal
    class="feedback-modal"
    :class="{ 'feedback-modal--danger': isDanger }"
    :model-value="feedbackState.open"
    :title="feedbackState.title"
    width="280px"
    close-label="닫기"
    :show-cancel="feedbackState.showCancel"
    :show-confirm="true"
    @update:model-value="onDialogToggle"
  >
    <div class="feedback-modal__message">
      <span v-if="isDanger" class="feedback-modal__icon" aria-hidden="true">
        <Icon name="delete" :size="20" color="var(--color-system-red-500)" />
      </span>
      <Typography
        as="div"
        variant="body-sm-m"
        color="var(--color-neutral-gray-900)"
        line-height="20px"
      >
        <p
          v-for="(line, index) in feedbackState.lines"
          :key="index"
          class="feedback-modal__line"
          :class="{ 'feedback-modal__line--sub': isDanger && index > 0 }"
        >
          {{ line }}
        </p>
      </Typography>
    </div>

    <template #footer="{ close }">
      <AppButton
        v-if="feedbackState.showCancel"
        class="app-modal__button"
        variant="line"
        size="md"
        @click="close"
      >
        {{ feedbackState.cancelText }}
      </AppButton>
      <AppButton
        class="app-modal__button"
        size="md"
        :tone="isDanger ? 'danger' : undefined"
        @click="onConfirm"
      >
        {{ feedbackState.confirmText }}
      </AppButton>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import AppButton from '@/components/app/AppButton.vue'
import AppModal from '@/components/app/AppModal.vue'
import Icon from '@/components/app/Icon.vue'
import Typography from '@/components/app/Typography.vue'
import { closeFeedback, feedbackState } from '@/utils/feedback'

const isDanger = computed(() => feedbackState.tone === 'danger')

function onConfirm(): void {
  closeFeedback(true)
}

// 닫기(X)·취소·오버레이·ESC 는 모두 update:modelValue(false) 로 들어온다.
function onDialogToggle(value: boolean): void {
  if (!value) closeFeedback(false)
}
</script>

<style scoped lang="scss">
:global(.feedback-modal.app-modal) {
  border-radius: 8px;
  box-shadow: 0 0 6px 0 rgb(0 0 0 / 15%);
}

:global(.feedback-modal.app-modal .app-modal__header) {
  border-bottom: 0;
}

.feedback-modal {
  &__message {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    width: 100%;
    min-height: 40px;
    text-align: center;
  }

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background-color: var(--color-system-red-100);
  }

  &__line {
    margin: 0;

    // 삭제 확인의 안내 줄(되돌릴 수 없음)은 본문보다 한 단계 옅게 표시한다.
    &--sub {
      color: var(--color-neutral-gray-500);
    }
  }
}
</style>
