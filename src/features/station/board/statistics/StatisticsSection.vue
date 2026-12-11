<template>
  <BoardLayout class="statistics-section">
    <article class="statistics-section__board">
      <MetricSummaryPanel />
      <TrendChartPanel />
      <ComparisonTablePanel />
    </article>
  </BoardLayout>
</template>

<script setup lang="ts">
import BoardLayout from '../BoardLayout.vue'
import ComparisonTablePanel from './ComparisonTablePanel.vue'
import MetricSummaryPanel from './MetricSummaryPanel.vue'
import TrendChartPanel from './TrendChartPanel.vue'
</script>

<style scoped lang="scss">
.statistics-section {
  &__board {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
    padding: 16px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
    overflow: hidden;
  }
}
</style>
