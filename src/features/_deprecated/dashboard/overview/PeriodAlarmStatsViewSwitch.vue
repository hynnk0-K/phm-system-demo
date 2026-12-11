<template>
  <div class="period-alarm-stats-view-switch">
    <AppButton
      class="period-alarm-stats-view-switch__button"
      variant="text"
      size="xs"
      icon
      :width="24"
      aria-label="라인 차트 보기"
      :aria-pressed="model === 'line'"
      @click="model = 'line'"
    >
      <Icon name="chart_data" :size="24" :color="getViewIconColor('line')" />
    </AppButton>
    <AppButton
      class="period-alarm-stats-view-switch__button"
      variant="text"
      size="xs"
      icon
      :width="24"
      aria-label="막대 차트 보기"
      :aria-pressed="model === 'bar'"
      @click="model = 'bar'"
    >
      <Icon name="insert_chart" :size="24" :color="getViewIconColor('bar')" />
    </AppButton>
  </div>
</template>

<script setup lang="ts">
import { AppButton, Icon } from '@/components/app'
import type { AlarmStatsViewMode } from '@/features/_deprecated/dashboard/overview/types'

const model = defineModel<AlarmStatsViewMode>({ required: true })

function getViewIconColor(viewMode: AlarmStatsViewMode): string {
  return model.value === viewMode ? 'var(--color-primary-500)' : 'var(--color-neutral-gray-300)'
}
</script>

<style scoped lang="scss">
.period-alarm-stats-view-switch {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 6px;

  &__button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 24px;
    height: 24px;
    padding: 0;
    color: inherit;
    background: transparent;
    border: 0;
  }
}
</style>
