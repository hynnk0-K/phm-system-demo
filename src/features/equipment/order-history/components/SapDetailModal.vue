<template>
  <AppModal
    :model-value="modelValue"
    :title="title"
    width="640px"
    :show-cancel="false"
    confirm-label="확인"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="emit('update:modelValue', false)"
  >
    <div class="sap-detail-modal">
      <div v-if="loading" class="sap-detail-modal__loading">
        <Typography variant="body-md-r" color="var(--color-neutral-gray-500)">
          불러오는 중...
        </Typography>
      </div>
      <div v-else class="sap-detail-modal__grid">
        <div v-for="item in items" :key="item.label" class="sap-detail-modal__item">
          <Typography variant="body-xs-m" color="var(--color-neutral-gray-600)" line-height="1">
            {{ item.label }}
          </Typography>
          <Typography variant="label-md-m" color="var(--color-neutral-gray-900)">
            {{ item.value || '-' }}
          </Typography>
        </div>
      </div>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { AppModal, Typography } from '@/components/app'

import type { SapDetailItem } from '../types'

defineProps<{
  modelValue: boolean
  title: string
  items: SapDetailItem[]
  loading?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<style scoped lang="scss">
.sap-detail-modal {
  min-width: 0;

  &__loading {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 200px;
  }

  &__grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 16px;
    max-height: 520px;
    padding: 16px;
    overflow-y: auto;
    background-color: var(--color-secondary-navy-200);
    border-radius: 8px;
  }

  &__item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }
}
</style>
