<template>
  <div class="period-alarm-stats-summary">
    <div v-for="item in items" :key="item.label" class="period-alarm-stats-summary__row">
      <Typography variant="body-md-m" color="var(--color-neutral-gray-900)" nowrap>
        {{ item.label }}
      </Typography>
      <Typography variant="label-md-sb" color="var(--color-neutral-black)" nowrap>
        {{ item.value }}건
      </Typography>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'
import type { AlarmSummaryItem } from '@/features/_deprecated/dashboard/overview/types'

defineProps<{
  items: AlarmSummaryItem[]
}>()
</script>

<style scoped lang="scss">
.period-alarm-stats-summary {
  display: flex;
  flex-direction: column;
  padding: 8px 10px 0;
  border-right: 1px solid var(--color-neutral-gray-300);

  &__row {
    display: grid;
    grid-template-columns: minmax(0, 120px) auto;
    align-items: center;
    gap: 16px;
    padding: 10px 8px;
  }
}
</style>
