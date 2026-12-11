<template>
  <div class="filter-bar">
    <div class="filter-bar__group">
      <slot name="left" />
    </div>
    <div class="filter-bar__group">
      <slot name="right" />
    </div>
  </div>
</template>

<script setup lang="ts"></script>

<style scoped lang="scss">
.filter-bar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  height: 64px;
  padding: 16px;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--color-neutral-gray-300);
  border-radius: 8px;

  &__group {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }
}
</style>
