<template>
  <div class="equipment-list-filter">
    <label class="equipment-list-filter__item">
      <Typography variant="label-md-m" color="var(--color-neutral-black)" nowrap> 공정 </Typography>
      <AppSelect
        v-model="processFilter"
        class="equipment-list-filter__select"
        size="sm"
        placeholder="전체"
        full-width
        clearable
        :options="processOptions"
      />
    </label>

    <label class="equipment-list-filter__item">
      <Typography variant="label-md-m" color="var(--color-neutral-black)" nowrap> 상태 </Typography>
      <AppSelect
        v-model="statusFilter"
        class="equipment-list-filter__select"
        size="sm"
        placeholder="전체"
        full-width
        clearable
        :options="statusOptions"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import { AppSelect, Typography } from '@/components/app'

interface EquipmentListFilterOption<T extends string | number> {
  label: string
  value: T
}

defineProps<{
  processOptions: EquipmentListFilterOption<number>[]
  statusOptions: EquipmentListFilterOption<string>[]
}>()

const processFilter = defineModel<number | undefined>('process')
const statusFilter = defineModel<string | undefined>('status')
</script>

<style scoped lang="scss">
.equipment-list-filter {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  flex: 0 0 auto;
  min-height: 44px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--color-border);

  &__item {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 0;
    min-width: 0;
  }

  &__select {
    flex: 1 1 auto;
    min-width: 0;
    max-width: 160px;
  }
}
</style>
