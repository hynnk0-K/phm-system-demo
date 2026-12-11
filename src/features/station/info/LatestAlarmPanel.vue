<template>
  <SectionPanel title="최근 알람" background="muted" class="latest-alarm-panel">
    <dl class="latest-alarm-panel__list">
      <div v-for="item in items" :key="item.label" class="latest-alarm-panel__row">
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
  { label: '이슈 시간', value: '2026-10-16 14:00' },
  { label: '이슈 설비', value: 'Motor A' },
  { label: '알림 종류', value: '최근' },
  { label: '최근 상태', value: 'Normal' },
]
</script>

<style scoped lang="scss">
.latest-alarm-panel {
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
