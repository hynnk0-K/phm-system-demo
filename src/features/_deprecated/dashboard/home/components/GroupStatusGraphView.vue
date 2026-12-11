<template>
  <div class="group-status-graph-view">
    <div v-for="item in items" :key="item.diagTypeCode ?? ''" class="group-status-graph-view__item">
      <div class="group-status-graph-view__info">
        <Typography
          variant="body-md-b"
          color="var(--color-neutral-gray-700)"
          line-height="1"
          nowrap
        >
          {{ item.diagTypeCode }}
        </Typography>
        <Typography
          variant="body-xs-m"
          color="var(--color-neutral-gray-700)"
          line-height="1"
          nowrap
        >
          가동율 : {{ formatRate(item.utilizationRate) }}
        </Typography>
      </div>
      <div class="group-status-graph-view__graph">
        <Typography class="group-status-graph-view__value" as="div" variant="body-xs-b">
          <Typography
            as="span"
            variant="body-xs-b"
            color="var(--color-system-success-500)"
            line-height="1"
          >
            {{ item.normalCount ?? 0 }}
          </Typography>
          <Typography
            as="span"
            variant="body-xs-b"
            color="var(--color-neutral-gray-400)"
            line-height="1"
          >
            {{ item.offlineCount ?? 0 }}
          </Typography>
        </Typography>
        <div class="group-status-graph-view__track" aria-hidden="true">
          <span class="group-status-graph-view__bar" :style="{ width: getNormalBarWidth(item) }" />
        </div>
        <div class="group-status-graph-view__axis" aria-hidden="true">
          <Typography
            v-for="tick in axisTicks"
            :key="tick"
            variant="body-xs-m"
            color="var(--color-neutral-gray-500)"
            line-height="1"
          >
            {{ tick }}
          </Typography>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DiagTypeEquipmentCountResponse } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'

defineProps<{
  items: DiagTypeEquipmentCountResponse[]
}>()

const axisTicks = ['0', '20', '40', '60', '80', '100%']

function formatRate(rate: number | undefined): string {
  return (rate ?? 0).toFixed(2)
}

function getNormalBarWidth(item: DiagTypeEquipmentCountResponse): string {
  const total = item.totalCount ?? 0
  if (total === 0) return '0%'

  const normal = item.normalCount ?? 0
  const rate = Math.min(Math.max((normal / total) * 100, 0), 100)
  return `${rate}%`
}
</script>

<style scoped lang="scss">
.group-status-graph-view {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;

  &__item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    min-width: 0;
    padding: 10px 12px 10px 16px;
    border-right: 1px solid var(--color-neutral-gray-300);
    border-bottom: 1px solid var(--color-neutral-gray-300);
  }

  &__info {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 4px;
  }

  &__graph {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    width: 236px;
  }

  &__value {
    display: flex;
    justify-content: flex-end;
    gap: 32px;
    width: 100%;
    text-align: right;
  }

  &__track {
    width: 100%;
    height: 8px;
    overflow: hidden;
    border-radius: 4px;
    background-color: var(--color-neutral-gray-300);
  }

  &__bar {
    display: block;
    height: 100%;
    border-radius: 4px;
    background-color: var(--color-system-success-500);
  }

  &__axis {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
}
</style>
