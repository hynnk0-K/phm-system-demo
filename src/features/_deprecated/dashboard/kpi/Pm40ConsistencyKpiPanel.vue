<template>
  <SectionPanel class="pm40-consistency-kpi-panel" title="PM40 정합성">
    <div class="pm40-consistency-kpi-panel__list">
      <div
        v-for="item in consistencyItems"
        :key="item.label"
        class="pm40-consistency-kpi-panel__row"
      >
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
import { Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'

interface ConsistencyItem {
  label: string
  value: string
}

const consistencyItems: ConsistencyItem[] = [
  { label: '총 Noti Count', value: '15건' },
  { label: '총 Work order Count', value: '7건' },
  { label: '진단 정합성 OK 건수', value: '7건' },
  { label: '진단 정합성 NG 건수', value: '0건' },
]
</script>

<style scoped lang="scss">
.pm40-consistency-kpi-panel {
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
