<template>
  <div class="period-alarm-chart-header">
    <div class="period-alarm-chart-header__title">
      <Typography
        v-if="showTitle"
        variant="body-md-m"
        color="var(--color-neutral-gray-900)"
        line-height="1"
      >
        {{ title }}
      </Typography>
    </div>
    <div v-if="previousDate && currentDate" class="period-alarm-chart-header__range">
      <Typography variant="body-sm-m" color="var(--color-neutral-gray-500)" line-height="1" nowrap>
        {{ previousDate }}
      </Typography>
      <Typography variant="body-sm-m" color="var(--color-neutral-gray-400)" line-height="1" nowrap>
        ↔
      </Typography>
      <Typography variant="body-sm-b" color="var(--color-neutral-gray-900)" line-height="1" nowrap>
        {{ currentDate }}
      </Typography>
    </div>
    <Typography
      v-else-if="measuredAt"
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

withDefaults(
  defineProps<{
    title: string
    measuredAt?: string
    // 전일/금일 날짜 범위 (둘 다 있으면 measuredAt 대신 "전일 ↔ 금일" 표시)
    previousDate?: string
    currentDate?: string
    showTitle?: boolean
  }>(),
  {
    measuredAt: undefined,
    previousDate: undefined,
    currentDate: undefined,
    showTitle: true,
  },
)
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

  &__range {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 0 0 auto;
  }
}
</style>
