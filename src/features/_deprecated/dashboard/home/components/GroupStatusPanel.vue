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

      <div class="group-status-panel__header-right">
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

        <div class="group-status-panel__view-switch">
          <AppButton
            class="group-status-panel__view-button"
            variant="text"
            size="xs"
            icon
            :width="24"
            aria-label="리스트 보기"
            :aria-pressed="activeViewMode === 'list'"
            @click="activeViewMode = 'list'"
          >
            <Icon name="list_alt" :size="24" :color="getViewIconColor('list')" />
          </AppButton>
          <AppButton
            class="group-status-panel__view-button"
            variant="text"
            size="xs"
            icon
            :width="24"
            aria-label="그래프 보기"
            :aria-pressed="activeViewMode === 'graph'"
            @click="activeViewMode = 'graph'"
          >
            <Icon name="insert_chart" :size="24" :color="getViewIconColor('graph')" />
          </AppButton>
        </div>
      </div>
    </template>

    <div class="group-status-panel__content">
      <StatusSummaryRow
        :total-count="data.totalCount ?? 0"
        :normal-count="data.normalCount ?? 0"
        :warning-count="data.warningCount ?? 0"
        :alert-count="data.alertCount ?? 0"
        :offline-count="data.offlineCount ?? 0"
      />
      <GroupStatusGraphView v-if="activeViewMode === 'graph'" :items="diagTypeEquipmentCounts" />
      <GroupStatusListView v-else :items="diagTypeEquipmentCounts" />
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

import type { DashboardOverviewResponse } from '@/apis/dashboard/dashboardApi'
import { AppBadge, AppButton, Icon, Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'
import type { HealthStatus } from '@/constants/healthStatus'
import GroupStatusGraphView from '@/features/_deprecated/dashboard/home/components/GroupStatusGraphView.vue'
import GroupStatusListView from '@/features/_deprecated/dashboard/home/components/GroupStatusListView.vue'
import StatusSummaryRow from '@/features/_deprecated/dashboard/home/components/StatusSummaryRow.vue'
import { formatDateTime } from '@/utils/date'

type GroupStatusViewMode = 'list' | 'graph'

const props = defineProps<{
  data: DashboardOverviewResponse
  title: string
  routeTo?: RouteLocationRaw
}>()

const activeViewMode = ref<GroupStatusViewMode>('graph')

const diagTypeEquipmentCounts = computed(() => props.data.diagTypeEquipmentCounts ?? [])

const badge = computed<{ label: string; variant: HealthStatus }>(() => {
  const alert = props.data.alertCount ?? 0
  const warning = props.data.warningCount ?? 0
  if (alert > 0) return { label: '경고', variant: 'alert' }
  if (warning > 0) return { label: '주의', variant: 'warning' }
  return { label: '정상', variant: 'normal' }
})

function getViewIconColor(viewMode: GroupStatusViewMode): string {
  return activeViewMode.value === viewMode
    ? 'var(--color-primary-500)'
    : 'var(--color-neutral-gray-300)'
}
</script>

<style scoped lang="scss">
.group-status-panel.section-panel {
  align-self: start;
  height: auto;
  min-height: 170px;
}

.group-status-panel {
  &__header-right {
    display: flex;
    align-items: center;
    gap: 36px;
  }

  &__title-link {
    display: flex;
    align-items: center;
    min-width: 0;
    border-radius: 4px;
    text-decoration: none;
  }

  &__message,
  &__view-switch {
    display: flex;
    align-items: center;
  }

  &__message {
    gap: 2px;
  }

  &__view-switch {
    gap: 6px;
  }

  &__message-status {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__view-button {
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

  &__content {
    display: flex;
    flex-direction: column;
    padding-top: 12px;
  }
}
</style>
