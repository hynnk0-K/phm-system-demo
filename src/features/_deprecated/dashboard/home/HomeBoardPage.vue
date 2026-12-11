<template>
  <StatusBoardSection v-model:expanded="isSummaryExpanded" :group-node-items="groupNodeItems" />
</template>

<script setup lang="ts">
import StatusBoardSection from '@/features/_deprecated/dashboard/home/components/StatusBoardSection.vue'
import { useDashboardContext } from '@/features/_deprecated/dashboard/useDashboardContext'

const { groupNodeItems, isSummaryExpanded } = useDashboardContext()
</script>
