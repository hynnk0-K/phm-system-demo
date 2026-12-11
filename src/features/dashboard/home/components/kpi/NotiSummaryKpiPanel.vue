<template>
  <SectionPanel class="noti-summary-kpi-panel" title="PM40 목록">
    <div class="noti-summary-kpi-panel__list">
      <div v-for="item in items" :key="item.label" class="noti-summary-kpi-panel__row">
        <Typography variant="body-md-m" color="var(--color-neutral-gray-900)" nowrap>
          {{ item.label }}
        </Typography>
        <Typography variant="label-md-sb" color="var(--color-neutral-black)" nowrap>
          {{ item.value }}
        </Typography>
      </div>
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { NotiSummary } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'

const props = defineProps<{ noti?: NotiSummary }>()

function formatCount(value: number | undefined): string {
  return value != null ? `${value.toLocaleString()}건` : '-'
}

const items = computed(() => [
  { label: '총 Noti Count', value: formatCount(props.noti?.totalNotiCount) },
  { label: '총 Work order Count', value: formatCount(props.noti?.totalWorkOrderCount) },
  { label: '진단 정합성 OK 건수', value: formatCount(props.noti?.verdictOkCount) },
  { label: '진단 정합성 NG 건수', value: formatCount(props.noti?.verdictNgCount) },
])
</script>

<style scoped lang="scss">
.noti-summary-kpi-panel {
  min-width: 0;
  background-color: var(--color-secondary-navy-100);

  &__list {
    display: flex;
    flex-direction: column;
    padding: 10px;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 8px;
  }
}
</style>
