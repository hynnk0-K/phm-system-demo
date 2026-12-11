<template>
  <SectionPanel class="diagnosis-list-kpi-panel" title="진단목록">
    <div class="diagnosis-list-kpi-panel__list">
      <div v-for="item in diagnosisItems" :key="item.label" class="diagnosis-list-kpi-panel__row">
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

interface DiagnosisItem {
  label: string
  value: string
}

const diagnosisItems: DiagnosisItem[] = [
  { label: '양산시작일', value: '2026.10' },
  { label: '누적 비가동 예방 시간', value: '250분' },
  { label: '누적 조치 건수', value: '7건' },
  { label: '진단 정확도', value: '100%' },
]
</script>

<style scoped lang="scss">
.diagnosis-list-kpi-panel {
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
