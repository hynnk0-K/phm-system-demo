<template>
  <div class="period-alarm-chart-header">
    <div class="period-alarm-chart-header__title">
      <Typography variant="body-md-m" color="var(--color-neutral-gray-900)" line-height="1">
        {{ title }}
      </Typography>
      <Typography
        v-if="totalCount !== undefined"
        variant="body-md-m"
        color="var(--color-primary-500)"
        line-height="1"
      >
        총 {{ totalCount }}건
      </Typography>
    </div>
    <Typography
      v-if="measuredAt"
      variant="body-sm-m"
      color="var(--color-neutral-gray-500)"
      line-height="1"
      nowrap
    >
      {{ measuredAt }} 기준
    </Typography>
  </div>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'

defineProps<{
  title: string
  totalCount?: number
  measuredAt?: string
}>()
</script>

<style scoped lang="scss">
.period-alarm-chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 13px;
  padding-right: 32px;

  &__title {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
}
</style>
