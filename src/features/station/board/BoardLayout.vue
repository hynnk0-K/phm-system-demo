<template>
  <section class="board-layout">
    <slot name="filter" />
    <div class="board-layout__scroll">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts"></script>

<style scoped lang="scss">
.board-layout {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  min-height: 0;
  height: 100%;

  &__scroll {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    overflow-y: auto;
  }
}
</style>
