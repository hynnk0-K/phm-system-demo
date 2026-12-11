<template>
  <div class="scroll-strip">
    <button
      v-show="canScrollPrev"
      type="button"
      class="scroll-strip__button scroll-strip__button--prev"
      :aria-label="prevLabel"
      @click="scrollByStep(-1)"
    >
      <Icon name="chevron_left" :size="iconSize" color="inherit" />
    </button>

    <div ref="viewportRef" class="scroll-strip__viewport" @scroll="updateScrollState">
      <div class="scroll-strip__track">
        <slot />
      </div>
    </div>

    <button
      v-show="canScrollNext"
      type="button"
      class="scroll-strip__button scroll-strip__button--next"
      :aria-label="nextLabel"
      @click="scrollByStep(1)"
    >
      <Icon name="chevron_right" :size="iconSize" color="inherit" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

import Icon from './Icon.vue'

interface ScrollStripProps {
  step?: number
  iconSize?: number
  prevLabel?: string
  nextLabel?: string
}

const props = withDefaults(defineProps<ScrollStripProps>(), {
  step: 0,
  iconSize: 16,
  prevLabel: '이전으로 이동',
  nextLabel: '다음으로 이동',
})

const viewportRef = ref<HTMLElement | null>(null)
const canScrollPrev = ref(false)
const canScrollNext = ref(false)

let resizeObserver: ResizeObserver | null = null
let mutationObserver: MutationObserver | null = null

function updateScrollState(): void {
  const viewport = viewportRef.value
  if (!viewport) return

  const { scrollLeft, scrollWidth, clientWidth } = viewport
  const threshold = 1

  canScrollPrev.value = scrollLeft > threshold
  canScrollNext.value = scrollLeft + clientWidth < scrollWidth - threshold
}

function scrollByStep(direction: -1 | 1): void {
  const viewport = viewportRef.value
  if (!viewport) return

  const distance = props.step > 0 ? props.step : viewport.clientWidth * 0.8
  viewport.scrollBy({ left: distance * direction, behavior: 'smooth' })
}

onMounted(() => {
  updateScrollState()

  const viewport = viewportRef.value
  if (!viewport) return

  resizeObserver = new ResizeObserver(updateScrollState)
  resizeObserver.observe(viewport)
  const track = viewport.firstElementChild
  if (track) resizeObserver.observe(track)

  mutationObserver = new MutationObserver(updateScrollState)
  if (track) {
    mutationObserver.observe(track, { childList: true, subtree: true, characterData: true })
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  mutationObserver?.disconnect()
})

watch(
  () => [props.step],
  () => {
    updateScrollState()
  },
)
</script>

<style scoped lang="scss">
.scroll-strip {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
  gap: var(--scroll-strip-button-gap, 4px);

  &__viewport {
    flex: 1 1 auto;
    min-width: 0;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  &__track {
    display: inline-flex;
    align-items: center;
    gap: var(--scroll-strip-gap, 0);
    width: max-content;
    min-width: 100%;
  }

  &__button {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--scroll-strip-button-size, 24px);
    height: var(--scroll-strip-button-size, 24px);
    padding: 0;
    color: var(--scroll-strip-button-color, var(--color-neutral-gray-700));
    background: var(--scroll-strip-button-bg, transparent);
    border: 0;
    border-radius: 50%;
    cursor: pointer;
    transition: background-color 120ms ease;

    &:hover {
      background: var(--scroll-strip-button-hover-bg, var(--color-neutral-gray-150));
    }

    &:focus-visible {
      outline: 2px solid var(--color-primary-500);
      outline-offset: 1px;
    }
  }
}
</style>
