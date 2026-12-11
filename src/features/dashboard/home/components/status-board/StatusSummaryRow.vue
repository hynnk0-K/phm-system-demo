<template>
  <div class="status-summary-row">
    <button
      v-for="item in items"
      :key="item.label"
      type="button"
      class="status-summary-row__item"
      :style="{ boxShadow: `inset 0 -2px 0 ${item.color}` }"
      @click="emit('select', { status: item.status })"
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
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'
import type { HealthStatus } from '@/constants/healthStatus'

import { statusBoardColors } from './statusBoardColors'

const props = defineProps<{
  totalCount: number
  normalCount: number
  warningCount: number
  alertCount: number
  offlineCount: number
}>()

const emit = defineEmits<{
  select: [payload: { status: HealthStatus; diagTypeCode?: string }]
}>()

const items = computed<{ label: string; value: number; color: string; status: HealthStatus }[]>(
  () => [
    {
      label: 'Normal',
      value: props.normalCount,
      color: statusBoardColors.normal,
      status: 'normal',
    },
    {
      label: 'Warning',
      value: props.warningCount,
      color: statusBoardColors.warning,
      status: 'warning',
    },
    {
      label: 'Alert',
      value: props.alertCount,
      color: statusBoardColors.alert,
      status: 'alert',
    },
    {
      label: 'Offline',
      value: props.offlineCount,
      color: statusBoardColors.offline,
      status: 'offline',
    },
  ],
)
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
    background: transparent;
    border: 0;
    cursor: pointer;

    &:hover {
      background-color: var(--color-neutral-gray-100);
    }
  }

  &__value {
    display: flex;
    align-items: flex-end;
    gap: 2px;
  }
}
</style>
