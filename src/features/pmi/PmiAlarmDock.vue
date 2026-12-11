<template>
  <div class="pmi-alarm-dock" :class="{ 'pmi-alarm-dock--open': isOpen }">
    <div class="pmi-alarm-dock__backdrop" aria-hidden="true" @click="closeDock" />

    <AppButton
      class="pmi-alarm-dock__toggle"
      variant="line"
      size="xs"
      :width="28"
      :aria-label="isOpen ? 'PMI 알람 리스트 닫기' : 'PMI 알람 리스트 열기'"
      :aria-expanded="isOpen"
      @click="toggleDock"
    >
      <Icon
        :name="isOpen ? 'chevron_right' : 'chevron_left'"
        :size="24"
        color="var(--color-primary-500)"
      />
    </AppButton>

    <PmiAlarmDockPanel class="pmi-alarm-dock__panel" :open="isOpen" @close="closeDock" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { AppButton, Icon } from '@/components/app'

import PmiAlarmDockPanel from './PmiAlarmDockPanel.vue'

const isOpen = ref(false)

function toggleDock(): void {
  isOpen.value = !isOpen.value
}

function closeDock(): void {
  isOpen.value = false
}
</script>

<style scoped lang="scss">
.pmi-alarm-dock {
  --pmi-alarm-panel-width: min(520px, calc(100vw - 48px));

  position: absolute;
  top: 162px;
  right: 0;
  z-index: 80;
  width: 0;
  height: 0;
  pointer-events: none;

  &__backdrop {
    position: fixed;
    inset: 0;
    pointer-events: none;
    background-color: rgb(0 0 0 / 30%);
    opacity: 0;
    transition: opacity 220ms ease;
  }

  &--open &__backdrop {
    pointer-events: auto;
    opacity: 1;
  }

  &__toggle {
    position: absolute;
    top: 0;
    right: 0;
    z-index: 1;
    pointer-events: auto;
    width: 36px;
    min-width: 36px;
    height: 56px;
    box-sizing: border-box;
    padding: 0;
    overflow: visible;
    color: var(--color-primary-500);
    background-color: var(--color-neutral-white);
    border: 0;
    border-radius: 6px 0 0 6px;
    box-shadow: -2px 0 8px rgb(0 0 0 / 10%);
    transition: right 220ms ease;

    &:hover,
    &:active,
    &:focus-visible {
      color: var(--color-primary-500);
      background-color: var(--color-neutral-white);
      border: 0;
    }
  }

  &__panel {
    position: absolute;
    top: 0;
    right: 0;
    pointer-events: auto;
    width: var(--pmi-alarm-panel-width);
    height: min(796px, calc(100vh - 196px));
    background-color: var(--color-neutral-white);
    border: 0;
    border-radius: 0 0 0 16px;
    box-shadow: 0 0 20px rgb(0 0 0 / 20%);
    transform: translateX(100%);
    transition: transform 220ms ease;
  }

  &--open &__panel {
    transform: translateX(0);
  }

  &--open &__toggle {
    right: var(--pmi-alarm-panel-width);
    border-radius: 6px 0 0 6px;
  }
}
</style>
