<template>
  <SectionPanel class="group-status-panel">
    <template #header>
      <RouterLink v-if="routeTo" class="group-status-panel__title-link" :to="routeTo">
        <Typography variant="body-md-b" color="var(--color-neutral-gray-800)">
          {{ title }}
        </Typography>
      </RouterLink>
      <Typography v-else variant="body-md-b" color="var(--color-neutral-gray-800)">
        {{ title }}
      </Typography>

      <div v-if="data.latestAlarm" class="group-status-panel__message">
        <div class="group-status-panel__message-status">
          <AppBadge :label="badge.label" :variant="badge.variant" />
          <Typography variant="label-md-b" color="var(--color-neutral-black)" nowrap>
            {{ data.latestAlarm.equipmentName }}
          </Typography>
        </div>
        <Typography variant="label-md-r" color="var(--color-neutral-black)" nowrap>
          ({{ formatDateTime(data.latestAlarm.issuedAt) }})
        </Typography>
      </div>
    </template>

    <div class="group-status-panel__content">
      <StatusSummaryRow
        :total-count="data.totalCount ?? 0"
        :normal-count="data.normalCount ?? 0"
        :warning-count="data.warningCount ?? 0"
        :alert-count="data.alertCount ?? 0"
        :offline-count="data.offlineCount ?? 0"
        @select="onSelectStatus"
      />
      <GroupStatusGraphView
        v-if="viewMode === 'graph'"
        :items="diagTypeEquipmentCounts"
        @select="onSelectStatus"
      />
      <GroupStatusListView v-else :items="diagTypeEquipmentCounts" @select="onSelectStatus" />
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

import type { DashboardOverviewResponse } from '@/apis/dashboard/dashboardApi'
import { AppBadge, Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'
import type { HealthStatus } from '@/constants/healthStatus'
import GroupStatusGraphView from '@/features/dashboard/home/components/status-board/GroupStatusGraphView.vue'
import GroupStatusListView from '@/features/dashboard/home/components/status-board/GroupStatusListView.vue'
import StatusSummaryRow from '@/features/dashboard/home/components/status-board/StatusSummaryRow.vue'
import { formatDateTime } from '@/utils/date'

export type GroupStatusViewMode = 'list' | 'graph'

const props = defineProps<{
  data: DashboardOverviewResponse
  title: string
  viewMode: GroupStatusViewMode
  routeTo?: RouteLocationRaw
}>()

const emit = defineEmits<{
  'select-status': [payload: { nodeId?: number; status: HealthStatus; diagTypeCode?: string }]
}>()

function onSelectStatus(payload: { status: HealthStatus; diagTypeCode?: string }): void {
  emit('select-status', { nodeId: props.data.nodeId, ...payload })
}

const diagTypeEquipmentCounts = computed(() => props.data.diagTypeEquipmentCounts ?? [])

const badge = computed<{ label: string; variant: HealthStatus }>(() => {
  const alert = props.data.alertCount ?? 0
  const warning = props.data.warningCount ?? 0
  if (alert > 0) return { label: '경고', variant: 'alert' }
  if (warning > 0) return { label: '주의', variant: 'warning' }
  return { label: '정상', variant: 'normal' }
})
</script>

<style scoped lang="scss">
.group-status-panel.section-panel {
  align-self: start;
  height: auto;
  min-height: 170px;
}

.group-status-panel {
  &__title-link {
    display: flex;
    align-items: center;
    min-width: 0;
    border-radius: 4px;
    text-decoration: none;
  }

  &__message {
    display: flex;
    align-items: center;
    gap: 2px;
  }

  &__message-status {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__content {
    display: flex;
    flex-direction: column;
    padding-top: 12px;
  }
}
</style>
