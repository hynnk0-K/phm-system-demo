<template>
  <div class="exploration-filter">
    <div class="exploration-filter__group">
      <AppButton variant="line" size="sm" :width="65" @click="emit('tag-setting')">
        태그 설정
      </AppButton>
      <AppDateRangePicker v-model="period" />
    </div>
    <div class="exploration-filter__group">
      <AppButton size="sm" @click="emit('search')">조회</AppButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AppButton, AppDateRangePicker } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'

const period = defineModel<AppDateRangeValue>('period', { required: true })

const emit = defineEmits<{
  search: []
  'tag-setting': []
}>()
</script>

<style scoped lang="scss">
.exploration-filter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  min-width: 0;

  &__group {
    display: flex;
    align-items: center;
    gap: 32px;
    min-width: 0;
  }
}
</style>
