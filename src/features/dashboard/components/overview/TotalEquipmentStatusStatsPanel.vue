<template>
  <SectionPanel class="total-equipment-status-stats-panel">
    <template #header>
      <div class="total-equipment-status-stats-panel__header">
        <div class="total-equipment-status-stats-panel__header-title">
          <Typography variant="title-md" color="var(--color-neutral-gray-900)">
            Total {{ totalCount }}
          </Typography>
        </div>
        <div class="total-equipment-status-stats-panel__header-status">
          <Icon name="info" size="sm" color="var(--color-secondary-navy-800)" filled />
          <Typography variant="label-md-b" nowrap>Unit State</Typography>
          <Typography variant="label-md-r" nowrap>(Real-time View)</Typography>
        </div>
      </div>
    </template>

    <div class="total-equipment-status-stats-panel__summary-list">
      <template v-for="(item, index) in statusSummaryItems" :key="item.label">
        <button
          type="button"
          class="total-equipment-status-stats-panel__summary-item"
          @click="openDiagList(item.status)"
        >
          <Typography variant="title-lg" :style="{ color: healthStatusColors[item.status] }">
            {{ item.value }}
          </Typography>
          <Typography
            variant="label-lg-r"
            color="var(--color-neutral-black)"
            class="total-equipment-status-stats-panel__summary-label"
          >
            {{ item.label }}
          </Typography>
        </button>
        <AppDivider
          v-if="index < statusSummaryItems.length - 1"
          direction="vertical"
          height="40px"
        />
      </template>
    </div>

    <EquipmentStatusListModal
      v-model="isStatusListOpen"
      :node-id="selectedNodeId"
      :status="selectedStatus"
    />
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { DashboardOverviewResponse } from '@/apis/dashboard/dashboardApi'
import { AppDivider, Icon, Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'
import { type HealthStatus, healthStatusColors } from '@/constants/healthStatus'
import EquipmentStatusListModal from '@/features/dashboard/components/overview/EquipmentStatusListModal.vue'

interface StatusSummaryItem {
  value: number
  label: string
  status: HealthStatus
}

const props = withDefaults(
  defineProps<{
    groupNodeItems?: DashboardOverviewResponse[]
    selectedNodeId?: number
  }>(),
  {
    groupNodeItems: () => [],
    selectedNodeId: undefined,
  },
)

const targetItems = computed(() => {
  if (props.selectedNodeId === undefined) return props.groupNodeItems
  return props.groupNodeItems.filter((item) => item.nodeId === props.selectedNodeId)
})

const totals = computed(() =>
  targetItems.value.reduce(
    (acc, item) => {
      acc.total += item.totalCount ?? 0
      acc.normal += item.normalCount ?? 0
      acc.warning += item.warningCount ?? 0
      acc.alert += item.alertCount ?? 0
      acc.offline += item.offlineCount ?? 0
      return acc
    },
    { total: 0, normal: 0, warning: 0, alert: 0, offline: 0 },
  ),
)

const totalCount = computed(() => totals.value.total)

const statusSummaryItems = computed<StatusSummaryItem[]>(() => [
  { value: totals.value.normal, label: 'Normal', status: 'normal' },
  { value: totals.value.warning, label: 'Warning', status: 'warning' },
  { value: totals.value.alert, label: 'Alert', status: 'alert' },
  { value: totals.value.offline, label: 'Offline', status: 'offline' },
])

const isStatusListOpen = ref(false)
const selectedStatus = ref<HealthStatus>('normal')

function openDiagList(status: HealthStatus): void {
  selectedStatus.value = status
  isStatusListOpen.value = true
}
</script>

<style scoped lang="scss">
.total-equipment-status-stats-panel {
  flex: 1 1 0;
  min-width: 0;
  height: 170px;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
  }

  &__header-status {
    display: flex;
    gap: 4px;
    color: var(--color-neutral-black);
    align-items: center;
  }

  &__summary-list {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 auto;
  }

  &__summary-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1 1 0;
    gap: 6px;
    padding: 8px;
    background-color: transparent;
    border: 0;
    border-radius: 8px;
    cursor: pointer;

    &:focus,
    &:focus-visible {
      outline: none;
    }

    &:hover .total-equipment-status-stats-panel__summary-label {
      text-decoration: underline;
    }
  }
}
</style>
