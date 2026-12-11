<template>
  <BoardLayout class="history-section">
    <AlarmHistoryPanel ref="alarmPanelRef" :period="props.period" />

    <EquipmentHistoryPanel ref="equipmentPanelRef" :period="props.period" />
  </BoardLayout>
</template>

<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'

import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'

import BoardLayout from '../BoardLayout.vue'
import AlarmHistoryPanel from './AlarmHistoryPanel.vue'
import EquipmentHistoryPanel from './EquipmentHistoryPanel.vue'

const props = defineProps<{
  period: AppDateRangeValue
  searchKey: number
}>()

const alarmPanelRef = useTemplateRef<{ refresh: () => void }>('alarmPanelRef')
const equipmentPanelRef = useTemplateRef<{ refresh: () => void }>('equipmentPanelRef')

function handleSearch() {
  alarmPanelRef.value?.refresh()
  equipmentPanelRef.value?.refresh()
}

watch(() => props.searchKey, handleSearch)
</script>
