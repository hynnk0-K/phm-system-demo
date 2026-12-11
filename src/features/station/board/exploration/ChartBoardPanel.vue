<template>
  <article class="chart-board-panel">
    <div class="chart-board-panel__header">
      <Typography as="span" variant="label-lg-m" color="var(--color-neutral-gray-700)">
        {{ title }}
      </Typography>
      <AppButton variant="text" size="md">설정</AppButton>
    </div>

    <Chart :option="option" />
  </article>
</template>

<script setup lang="ts">
import { AppButton, Typography } from '@/components/app'
import type { ChartOption } from '@/components/common/chart'
import { Chart } from '@/components/common/chart'

defineProps<{
  title: string
  option: ChartOption
}>()
</script>

<style scoped lang="scss">
.chart-board-panel {
  display: flex;
  flex: 1 0 182px;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  width: 100%;
  padding: 16px;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--color-neutral-gray-300);
  border-radius: 8px;
  overflow: hidden;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    height: 36px;
    padding: 8px 16px 8px 8px;
  }
}
</style>
