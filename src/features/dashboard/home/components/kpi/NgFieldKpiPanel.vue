<template>
  <SectionPanel class="ng-field-kpi-panel" title="PM40 NG-분야">
    <div class="ng-field-kpi-panel__list">
      <div v-for="item in items" :key="item.label" class="ng-field-kpi-panel__row">
        <Typography variant="body-md-m" color="var(--color-neutral-gray-900)" nowrap>
          {{ item.label }}
        </Typography>
        <Typography variant="label-md-sb" color="var(--color-neutral-black)" nowrap>
          {{ formatValue(item) }}
        </Typography>
      </div>
    </div>
  </SectionPanel>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'

interface NgFieldItem {
  label: string
  count: number
  location: string
}

withDefaults(defineProps<{ items?: NgFieldItem[] }>(), {
  items: () => [],
})

function formatValue(item: NgFieldItem): string {
  const count = `${item.count.toLocaleString()}건`
  return item.location ? `${count}(${item.location})` : count
}
</script>

<style scoped lang="scss">
.ng-field-kpi-panel {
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
