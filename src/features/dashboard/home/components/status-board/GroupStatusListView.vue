<template>
  <div class="group-status-list-view">
    <div class="group-status-list-view__legend-row">
      <div v-for="columnIndex in 2" :key="columnIndex" class="group-status-list-view__legend-cell">
        <span class="group-status-list-view__legend-spacer" aria-hidden="true" />
        <Typography
          v-for="metric in metricDefinitions"
          :key="metric.key"
          class="group-status-list-view__legend-label"
          variant="body-xs-m"
          :color="metric.color"
          line-height="1"
          nowrap
        >
          {{ metric.label }}
        </Typography>
      </div>
    </div>

    <div class="group-status-list-view__grid">
      <div
        v-for="item in items"
        :key="item.diagTypeCode ?? ''"
        class="group-status-list-view__item"
      >
        <div class="group-status-list-view__info">
          <Typography
            variant="body-md-b"
            color="var(--color-neutral-gray-700)"
            line-height="1"
            ellipsis
            nowrap
          >
            {{ getDiagTypeLabel(item.diagTypeCode ?? '') }}
          </Typography>
          <Typography
            variant="body-xs-m"
            color="var(--color-neutral-gray-700)"
            line-height="1"
            ellipsis
            nowrap
          >
            가동율 : {{ formatRate(item.utilizationRate) }}
          </Typography>
        </div>

        <div class="group-status-list-view__metrics">
          <button
            v-for="metric in metricDefinitions"
            :key="metric.key"
            type="button"
            class="group-status-list-view__metric"
            @click="emit('select', { status: metric.status, diagTypeCode: item.diagTypeCode })"
          >
            <Typography variant="label-lg-m" :color="metric.color" line-height="20px" nowrap>
              {{ getMetricValue(item, metric.key) }}
            </Typography>
            <span
              class="group-status-list-view__rate"
              :style="{
                color: metric.color,
                backgroundColor: metric.backgroundColor,
              }"
            >
              <Typography as="span" variant="body-xs-m" :color="metric.color" line-height="1">
                {{ getMetricRate(item, metric.key) }}
              </Typography>
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DiagTypeEquipmentCountResponse } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import type { HealthStatus } from '@/constants/healthStatus'

import { statusBoardBackgroundColors, statusBoardColors } from './statusBoardColors'

type MetricKey = 'normalCount' | 'warningCount' | 'alertCount' | 'offlineCount'

interface MetricDefinition {
  key: MetricKey
  label: string
  status: HealthStatus
  color: string
  backgroundColor: string
}

defineProps<{
  items: DiagTypeEquipmentCountResponse[]
}>()

const emit = defineEmits<{
  select: [payload: { status: HealthStatus; diagTypeCode?: string }]
}>()

const { getLabel: getDiagTypeLabel } = useDiagDataTypeOptions()

const metricDefinitions: MetricDefinition[] = (
  [
    { key: 'normalCount', label: 'Nor', status: 'normal' },
    { key: 'warningCount', label: 'Warn', status: 'warning' },
    { key: 'alertCount', label: 'Alert', status: 'alert' },
    { key: 'offlineCount', label: 'Off', status: 'offline' },
  ] satisfies { key: MetricKey; label: string; status: HealthStatus }[]
).map((metric) => ({
  key: metric.key,
  label: metric.label,
  status: metric.status,
  color: statusBoardColors[metric.status],
  backgroundColor: statusBoardBackgroundColors[metric.status],
}))

function formatRate(rate: number | undefined): string {
  return `${(rate ?? 0).toFixed(2)}%`
}

function getMetricValue(item: DiagTypeEquipmentCountResponse, key: MetricKey): number {
  return item[key] ?? 0
}

function getMetricRate(item: DiagTypeEquipmentCountResponse, key: MetricKey): string {
  const total = item.totalCount ?? 0
  if (total === 0) return '0%'
  const value = item[key] ?? 0
  return `${Math.round((value / total) * 100)}%`
}
</script>

<style scoped lang="scss">
.group-status-list-view {
  --group-status-list-metric-width: 43px;
  --group-status-list-metric-gap: clamp(6px, 2vw, 16px);

  display: flex;
  flex-direction: column;

  &__legend-row,
  &__grid {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    width: 100%;
  }

  &__legend-row {
    height: 22px;
    border-bottom: 1px solid var(--color-neutral-gray-300);
  }

  &__legend-cell {
    display: grid;
    grid-template-columns: minmax(0, 1fr) repeat(4, var(--group-status-list-metric-width));
    column-gap: var(--group-status-list-metric-gap);
    align-items: center;
    min-width: 0;
    height: 100%;
    padding: 2.5px 6px;
    border-right: 1px solid var(--color-neutral-gray-300);
  }

  &__legend-label {
    text-align: center;
  }

  &__item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: clamp(8px, 3vw, 12px);
    min-width: 0;
    padding: 6px;
    padding-left: 22px;
    border-right: 1px solid var(--color-neutral-gray-300);
    border-bottom: 1px solid var(--color-neutral-gray-300);

    &:nth-last-child(-n + 2) {
      border-bottom: 0;
    }
  }

  &__info {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    gap: 6px;
    min-width: 0;
    padding-top: 4px;
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(4, var(--group-status-list-metric-width));
    align-items: center;
    flex: 0 0 auto;
    column-gap: var(--group-status-list-metric-gap);
  }

  &__metric {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex: 0 0 auto;
    padding: 0;
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  &__rate {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: var(--group-status-list-metric-width);
    padding: 2px 8px;
    border-radius: 16px;
    white-space: nowrap;
  }
}
</style>
