<template>
  <section class="alarm-dock-filter" aria-label="PMI 알람 필터">
    <div class="alarm-dock-filter__fields">
      <label class="alarm-dock-filter__field">
        <Typography as="span" variant="body-xs-m" color="var(--color-neutral-gray-700)" nowrap>
          메인라인
        </Typography>
        <AppSelect
          class="alarm-dock-filter__select"
          size="sm"
          placeholder="선택"
          :model-value="selectedMainLine"
          :options="mainLineOptions"
          full-width
          @update:model-value="(value) => emit('update:selectedMainLine', value)"
        />
      </label>

      <label class="alarm-dock-filter__field">
        <Typography as="span" variant="body-xs-m" color="var(--color-neutral-gray-700)" nowrap>
          설비
        </Typography>
        <AppSelect
          class="alarm-dock-filter__select"
          size="sm"
          placeholder="선택"
          :model-value="selectedSubLine"
          :options="subLineOptions"
          full-width
          @update:model-value="(value) => emit('update:selectedSubLine', value)"
        />
      </label>
    </div>

    <AppButtonGroup
      class="alarm-dock-filter__sort-tabs"
      :model-value="activeSortTab"
      :items="sortTabs"
      size="sm"
      allow-reselect
      :width="104"
      aria-label="알람 정렬 기준"
      @update:model-value="handleSortTabUpdate"
    >
      <template #item="{ item, isActive, textColor }">
        <Typography as="span" variant="body-sm-m" :color="textColor" line-height="16px" nowrap>
          {{ item.label }}
        </Typography>
        <Icon
          v-if="isActive"
          :name="sortDirection === 'asc' ? 'arrow_upward' : 'arrow_downward'"
          :size="12"
          color="var(--color-neutral-white)"
        />
      </template>
    </AppButtonGroup>
  </section>
</template>

<script setup lang="ts">
import { AppButtonGroup, AppSelect, Icon, Typography } from '@/components/app'

import type { AlarmSortDirection, AlarmSortTab, PmiSelectOption } from '../types'

const props = defineProps<{
  selectedMainLine?: string
  selectedSubLine?: string
  activeSortTab: AlarmSortTab
  sortDirection: AlarmSortDirection
  mainLineOptions: PmiSelectOption[]
  subLineOptions: PmiSelectOption[]
  sortTabs: { label: string; value: AlarmSortTab }[]
}>()

const emit = defineEmits<{
  'update:selectedMainLine': [value: string | number | undefined]
  'update:selectedSubLine': [value: string | number | undefined]
  'update:activeSortTab': [value: AlarmSortTab]
  'update:sortDirection': [value: AlarmSortDirection]
}>()

function handleSortTabUpdate(value: string | number): void {
  if (value !== 'count' && value !== 'period') {
    return
  }

  if (value === props.activeSortTab) {
    emit('update:sortDirection', props.sortDirection === 'asc' ? 'desc' : 'asc')
    return
  }

  emit('update:activeSortTab', value)
  emit('update:sortDirection', 'desc')
}
</script>

<style scoped lang="scss">
.alarm-dock-filter {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 8px 16px;

  &__fields {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  &__field {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  &__select {
    flex: 1 1 0;
    min-width: 0;
  }

  &__sort-tabs {
    flex-shrink: 0;
    height: 28px;
    border-color: var(--color-neutral-gray-300);
  }
}
</style>
