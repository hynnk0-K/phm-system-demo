<template>
  <div class="status-summary-row">
    <div
      v-for="item in items"
      :key="item.label"
      class="status-summary-row__item"
      :style="{ boxShadow: `inset 0 -2px 0 ${item.color}` }"
    >
      <Typography variant="label-md-b" :color="item.color" line-height="1">
        {{ item.label }}
      </Typography>
      <div class="status-summary-row__value">
        <Typography variant="body-lg-b" :color="item.color" line-height="1">
          {{ item.value }}
        </Typography>
        <Typography variant="body-md-r" :color="item.color" line-height="1">
          /{{ totalCount }}
        </Typography>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'

const props = defineProps<{
  totalCount: number
  normalCount: number
  warningCount: number
  alertCount: number
  offlineCount: number
}>()

const items = computed(() => [
  { label: 'Normal', value: props.normalCount, color: 'var(--color-system-success-500)' },
  { label: 'Warning', value: props.warningCount, color: 'var(--color-system-warning-500)' },
  { label: 'Alert', value: props.alertCount, color: 'var(--color-system-red-500)' },
  { label: 'Offline', value: props.offlineCount, color: 'var(--color-neutral-gray-700)' },
])
</script>

<style scoped lang="scss">
.status-summary-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
  padding: 0 12px 12px;
  border-bottom: 1px solid var(--color-neutral-gray-300);

  &__item {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    min-width: 0;
    padding: 4px 16px 6px;
  }

  &__value {
    display: flex;
    align-items: flex-end;
    gap: 2px;
  }
}
</style>
