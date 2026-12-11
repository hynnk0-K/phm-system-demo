<template>
  <div ref="cardRef" class="drawing-widget" :style="boundedStyle">
    <div ref="handleRef" class="drawing-widget__header">
      <Typography variant="body-md-b" color="var(--color-neutral-black)">
        {{ detail.title }}
      </Typography>
      <AppButton
        class="drawing-widget__close"
        variant="ghost"
        size="xs"
        icon
        :width="24"
        aria-label="닫기"
        @click="emit('close')"
      >
        <Icon name="close" :size="16" color="var(--color-neutral-gray-600)" />
      </AppButton>
    </div>

    <div class="drawing-widget__content">
      <div class="drawing-widget__stats">
        <div v-for="item in detail.stats" :key="item.label" class="drawing-widget__stat-item">
          <Typography variant="body-sm-sb" color="var(--color-neutral-black)" line-height="1">
            {{ item.value }}
          </Typography>
          <Typography variant="body-xs-m" color="var(--color-neutral-gray-500)" line-height="1">
            {{ item.label }}
          </Typography>
        </div>
      </div>

      <div class="drawing-widget__metric-list">
        <div v-for="metric in detail.metrics" :key="metric.id" class="drawing-widget__metric">
          <Typography variant="body-md-m" color="var(--color-neutral-black)">
            {{ metric.name }}
          </Typography>
          <div class="drawing-widget__metric-graph">
            <div class="drawing-widget__metric-values">
              <Typography
                v-for="segment in metric.segments"
                :key="`${metric.id}-${segment.status}`"
                variant="body-xs-b"
                :color="getSegmentColor(segment.status)"
                class="drawing-widget__metric-value"
                :style="{ flexGrow: segment.value }"
              >
                {{ segment.value }}
              </Typography>
            </div>
            <div class="drawing-widget__metric-bar">
              <span
                v-for="segment in metric.segments"
                :key="`${metric.id}-${segment.status}-bar`"
                class="drawing-widget__metric-segment"
                :style="{
                  flexGrow: segment.value,
                  backgroundColor: getSegmentColor(segment.status),
                }"
              />
            </div>
            <div class="drawing-widget__metric-axis">
              <Typography
                v-for="tick in axisTicks"
                :key="tick"
                variant="body-xs-m"
                color="var(--color-neutral-gray-500)"
              >
                {{ tick }}
              </Typography>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDraggable } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import { AppButton, Icon, Typography } from '@/components/app'
import type { HealthStatus } from '@/constants/healthStatus'
import { healthStatusColors } from '@/constants/healthStatus'

import type { DrawingWidgetDetail } from './types'

const props = defineProps<{
  detail: DrawingWidgetDetail
  containerElement?: HTMLElement | null
}>()

const emit = defineEmits<{
  (event: 'close'): void
}>()

const axisTicks = ['0', '20', '40', '60', '80', '100%']
const cardRef = ref<HTMLElement | null>(null)
const handleRef = ref<HTMLElement | null>(null)
const containerElement = computed(() => props.containerElement ?? undefined)
const getSegmentColor = (status: HealthStatus) => healthStatusColors[status]

const { x, y } = useDraggable(cardRef, {
  initialValue: {
    x: props.detail.initialX,
    y: props.detail.initialY,
  },
  handle: handleRef,
  containerElement,
  preventDefault: true,
})

const boundedPosition = computed(() => {
  const container = props.containerElement
  const card = cardRef.value

  if (!container || !card) {
    return {
      x: x.value,
      y: y.value,
    }
  }

  return {
    x: clamp(x.value, 0, Math.max(container.clientWidth - card.offsetWidth, 0)),
    y: clamp(y.value, 0, Math.max(container.clientHeight - card.offsetHeight, 0)),
  }
})

const boundedStyle = computed(() => ({
  left: `${boundedPosition.value.x}px`,
  top: `${boundedPosition.value.y}px`,
}))

watch(boundedPosition, (position) => {
  if (position.x !== x.value) {
    x.value = position.x
  }

  if (position.y !== y.value) {
    y.value = position.y
  }
})

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
</script>

<style scoped lang="scss">
.drawing-widget {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 398px;
  padding: 8px;
  overflow: hidden;
  background-color: var(--color-neutral-white);
  border-radius: 8px;
  box-shadow: 0 0 10px rgb(0 0 0 / 20%);

  // TODO: 좌표 편집 화면이 생기면 도면 좌표/드래그 저장 로직 공통화 검토
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 24px;
    cursor: move;
    user-select: none;
  }

  &__close {
    flex: 0 0 auto;
  }

  &__content {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    padding: 8px 12px 16px 8px;
    background-color: var(--color-secondary-navy-200);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0;
    width: 100%;
    padding: 8px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-border);
    border-radius: 6px;
  }

  &__stat-item {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    padding: 0 8px;
    white-space: nowrap;

    &:not(:nth-child(3n)) {
      border-right: 1px solid var(--color-neutral-gray-150);
    }

    &:nth-child(n + 4) {
      padding-top: 8px;
      margin-top: 8px;
      border-top: 1px solid var(--color-neutral-gray-150);
    }
  }

  &__metric-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
  }

  &__metric {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 236px;
    align-items: center;
    min-width: 280px;
  }

  &__metric-graph {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  &__metric-values {
    display: flex;
    height: 11px;
  }

  &__metric-value {
    min-width: 12px;
    text-align: right;
  }

  &__metric-bar {
    display: flex;
    width: 100%;
    height: 20px;
    overflow: hidden;
    border-radius: 4px;
  }

  &__metric-segment {
    display: block;
    min-width: 0;
  }

  &__metric-axis {
    display: flex;
    justify-content: space-between;
    width: 100%;
  }
}
</style>
