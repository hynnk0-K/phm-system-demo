<template>
  <div class="equipment-info-page">
    <PageHeaderContent>
      <EquipmentInfoFilter
        :filters="filters"
        @update-filter="updateFilter"
        @reset="handleResetAll"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="equipment-info-page__content" padding="16px">
      <EquipmentListPanel
        ref="equipmentListRef"
        class="equipment-info-page__panel"
        :applied-filters="appliedFilters"
        @select="handleSelectEquipment"
      />
      <BomMaterialPanel class="equipment-info-page__panel" :equipment-nos="selectedEquipmentNos" />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'

import BomMaterialPanel from './components/BomMaterialPanel.vue'
import EquipmentInfoFilter from './components/EquipmentInfoFilter.vue'
import EquipmentListPanel from './components/EquipmentListPanel.vue'
import type { EquipmentInfoFilterKey } from './types'

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<EquipmentInfoFilterKey>({
    fields: [
      { key: 'shop', label: '샵' },
      { key: 'mainLine', label: '메인라인' },
      { key: 'subLine', label: '설비' },
      { key: 'station', label: '호기' },
    ],
    // 대시보드 스테이션 목록 등에서 ?shop=&mainLine=&subLine=&station= 으로 진입 시 필터 시드
    cascade: ['shop', 'mainLine', 'subLine', 'station'],
    consumeQuery: true,
  })

const equipmentListRef = useTemplateRef<InstanceType<typeof EquipmentListPanel>>('equipmentListRef')

// 상단 설비 목록에서 멀티 선택한 설비 → 하단 BOM/자재 목록 조회 기준
const selectedEquipmentNos = ref<string[]>([])

function handleSelectEquipment(equipments: { id: number; equipmentNo: string }[]): void {
  selectedEquipmentNos.value = equipments.map((equipment) => equipment.equipmentNo)
}

// 필터 초기화: 검색조건 리셋 + 설비 선택 해제(→ BOM/자재 목록도 비워짐)
function handleResetAll(): void {
  handleReset()
  equipmentListRef.value?.clearSelection()
}
</script>

<style scoped lang="scss">
.equipment-info-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__content {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  &__panel {
    flex: 1 1 0;
    min-height: 0;
  }
}
</style>
