<template>
  <DrawingBoardSection v-model:expanded="isSummaryExpanded" :node-id="selectedNodeId" />
</template>

<script setup lang="ts">
import DrawingBoardSection from '@/features/_deprecated/dashboard/group/components/DrawingBoardSection.vue'
import { useDashboardContext } from '@/features/_deprecated/dashboard/useDashboardContext'

const { selectedNodeId, isSummaryExpanded } = useDashboardContext()
</script>
