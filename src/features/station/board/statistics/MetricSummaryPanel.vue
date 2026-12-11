<template>
  <header class="metric-summary-panel">
    <div class="metric-summary-panel__metric">
      <Typography variant="body-md-m" color="var(--color-neutral-gray-700)">
        {{ activeMetric.label }}
      </Typography>
      <Typography variant="title-lg" as="strong">{{ activeMetric.value }}</Typography>
      <Typography variant="body-md-m" color="var(--color-system-red-500)">
        ▲ {{ activeMetric.delta }} ({{ activeMetric.deltaPercent }})
      </Typography>
    </div>

    <AppSegmentedTabs v-model="selectedMetric" :items="metricTabs" shape="pill" />
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { AppSegmentedTabs, Typography } from '@/components/app'

type MetricName = 'velocity' | 'temperature' | 'current'

interface MetricOption {
  name: MetricName
  label: string
  value: string
  delta: string
  deltaPercent: string
}

const metricOptions: MetricOption[] = [
  { name: 'velocity', label: 'Velocity', value: '71.03', delta: '6.12', deltaPercent: '+9.70%' },
  {
    name: 'temperature',
    label: 'Temperature',
    value: '36.5',
    delta: '0.8',
    deltaPercent: '+2.24%',
  },
  { name: 'current', label: 'Current', value: '12.4', delta: '0.3', deltaPercent: '+2.48%' },
]

const metricTabs = metricOptions.map((metric) => ({ label: metric.label, value: metric.name }))

const selectedMetric = ref<MetricName>('velocity')

const activeMetric = computed(
  () => metricOptions.find((metric) => metric.name === selectedMetric.value) ?? metricOptions[0],
)
</script>

<style scoped lang="scss">
.metric-summary-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
  width: 100%;
  min-height: 36px;
  padding: 8px 16px 8px 8px;

  &__metric {
    display: flex;
    align-items: center;
    gap: 24px;
    min-width: 0;
  }
}
</style>
