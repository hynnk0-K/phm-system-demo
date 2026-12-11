<template>
  <SectionPanel title="PM Module" background="muted" class="pm-module-panel">
    <dl class="pm-module-panel__list">
      <div v-for="item in items" :key="item.label" class="pm-module-panel__row">
        <Typography
          as="dt"
          variant="body-md-m"
          color="var(--color-neutral-gray-900)"
          line-height="1"
          nowrap
        >
          {{ item.label }}
        </Typography>
        <Typography
          as="dd"
          variant="label-md-sb"
          color="var(--color-neutral-black)"
          line-height="1"
          nowrap
        >
          {{ item.value }}
        </Typography>
      </div>
    </dl>
  </SectionPanel>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'

type InfoItem = {
  label: string
  value: string
}

const items: InfoItem[] = [
  { label: '이슈 시간', value: '2026-10-16 15:00' },
  { label: '알림 상태', value: '진행중' },
  { label: '지시 상태', value: '-' },
  { label: '보고서', value: 'Report.pdf' },
]
</script>

<style scoped lang="scss">
.pm-module-panel {
  width: 100%;
  flex: 1 1 0;
  min-height: 0;

  &__list {
    display: flex;
    flex-direction: column;
    width: 100%;
    margin: 0;
    padding: 10px;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 8px;

    dd {
      margin: 0;
      text-align: right;
    }
  }
}
</style>
