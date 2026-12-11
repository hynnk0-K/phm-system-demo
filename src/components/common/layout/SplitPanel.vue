<template>
  <div
    ref="container"
    class="split-panel"
    :class="{ 'split-panel--dragging': dragging }"
    :style="panelStyle"
  >
    <div class="split-panel__pane"><slot name="start" /></div>
    <div
      v-if="collapsedStartWidth === undefined"
      class="split-panel__handle"
      role="separator"
      tabindex="0"
      aria-label="좌우 영역 너비 조절"
      aria-orientation="vertical"
      :aria-valuenow="Math.round(startWidth)"
      :aria-valuemin="Math.round(bounds.min)"
      :aria-valuemax="Math.round(bounds.max)"
      @pointerdown="startDrag"
      @pointermove="moveDrag"
      @pointerup="stopDrag"
      @pointercancel="stopDrag"
      @lostpointercapture="stopDrag"
      @keydown.left.prevent="adjustWidth(-20)"
      @keydown.right.prevent="adjustWidth(20)"
      @dblclick="resetWidth"
    />
    <div class="split-panel__pane"><slot name="end" /></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    initialWidth: number
    minStartWidth?: number
    minEndWidth?: number
    // 값을 주면 왼쪽 영역을 이 너비(px)로 접고 드래그 핸들을 숨긴다. 펼치면 접기 전 너비로 돌아간다.
    collapsedStartWidth?: number
  }>(),
  { minStartWidth: 280, minEndWidth: 320, collapsedStartWidth: undefined },
)

const HANDLE_WIDTH = 16
const container = ref<HTMLDivElement>()
const containerWidth = ref(0)
const requestedWidth = ref(props.initialWidth)
const dragging = ref(false)
let observer: ResizeObserver | undefined
let dragOrigin = 0
let dragWidth = 0

const bounds = computed(() => {
  const available = Math.max(0, containerWidth.value - HANDLE_WIDTH)
  // 좁은 화면에서는 양쪽 최소 너비를 같은 비율로 줄인다.
  const ratio = Math.min(1, available / (props.minStartWidth + props.minEndWidth))
  return { min: props.minStartWidth * ratio, max: available - props.minEndWidth * ratio }
})
const startWidth = computed(() =>
  Math.min(bounds.value.max, Math.max(bounds.value.min, requestedWidth.value)),
)
const panelStyle = computed(() => {
  if (props.collapsedStartWidth !== undefined) {
    return {
      gridTemplateColumns: `${props.collapsedStartWidth}px minmax(0, 1fr)`,
      columnGap: '8px',
    }
  }
  return {
    gridTemplateColumns: `${containerWidth.value ? startWidth.value : props.initialWidth}px ${HANDLE_WIDTH}px minmax(0, 1fr)`,
  }
})

function startDrag(event: PointerEvent): void {
  if (event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
  event.preventDefault()
  event.currentTarget.setPointerCapture(event.pointerId)
  dragOrigin = event.clientX
  dragWidth = startWidth.value
  dragging.value = true
}

function moveDrag(event: PointerEvent): void {
  if (!dragging.value) return
  requestedWidth.value = Math.min(
    bounds.value.max,
    Math.max(bounds.value.min, dragWidth + event.clientX - dragOrigin),
  )
}

function stopDrag(): void {
  dragging.value = false
}

function adjustWidth(delta: number): void {
  requestedWidth.value = Math.min(
    bounds.value.max,
    Math.max(bounds.value.min, startWidth.value + delta),
  )
}

function resetWidth(): void {
  stopDrag()
  requestedWidth.value = props.initialWidth
}

onMounted(() => {
  if (!container.value) return
  containerWidth.value = container.value.clientWidth
  observer = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width > 0) containerWidth.value = entry.contentRect.width
  })
  observer.observe(container.value)
})
onDeactivated(resetWidth)
onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped lang="scss">
.split-panel {
  display: grid;
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;

  &--dragging {
    user-select: none;
    cursor: col-resize;
  }

  &__pane {
    display: flex;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }

  &__handle {
    position: relative;
    cursor: col-resize;
    touch-action: none;
    outline: none;

    &::after {
      position: absolute;
      top: 0;
      bottom: 0;
      left: 4px;
      width: 1px;
      content: '';
      background: var(--color-neutral-gray-200);
    }

    &::before {
      position: absolute;
      top: 50%;
      left: 8px;
      width: 4px;
      height: 30px;
      margin: -2px;
      content: '';
      border-inline: 1.5px solid var(--color-neutral-gray-400);
      transform: translateY(-50%);
    }

    &:focus-visible {
      outline: 1px dashed var(--color-neutral-gray-400);
      outline-offset: -2px;
    }
  }
}
</style>
