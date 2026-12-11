<template>
  <button
    type="button"
    class="map-marker"
    :class="markerClass"
    :style="markerStyle"
    :aria-label="item.name"
    :aria-pressed="active"
  >
    <Typography v-if="appearance !== 'dot'" variant="label-md-b" :color="labelColor" nowrap>
      {{ item.name }}
    </Typography>
    <Typography
      v-if="appearance !== 'dot' && item.count !== undefined"
      variant="label-md-m"
      :color="countColor"
      nowrap
    >
      {{ item.count }}
    </Typography>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'
import { healthStatusColors, healthStatusStrokeColors } from '@/constants/healthStatus'

import type { MapMarkerItem } from './types'

// 도면 위 마커 버튼. 위치/크기는 이미지 기준 백분율이라 이미지 컨테이너가 position: relative 여야 한다.
// 상태 색상은 healthStatus 상수를 그대로 쓴다. (테두리·값 = 상태색, 선택 시 배경 = 상태 연한색)
const props = withDefaults(
  defineProps<{
    item: MapMarkerItem
    active?: boolean
    appearance?: 'button' | 'dot'
  }>(),
  {
    active: false,
    appearance: 'button',
  },
)

const status = computed(() => props.item.status ?? 'normal')

const markerStyle = computed<Record<string, string | undefined>>(() => ({
  // 점은 저장된 버튼 영역의 중심에 고정 크기로 배치한다.
  left: `${props.item.x + (props.appearance === 'dot' ? (props.item.width ?? 0) / 2 : 0)}%`,
  top: `${props.item.y + (props.appearance === 'dot' ? (props.item.height ?? 0) / 2 : 0)}%`,
  width:
    props.appearance === 'dot' ? '16px' : props.item.width ? `${props.item.width}%` : undefined,
  height:
    props.appearance === 'dot' ? '16px' : props.item.height ? `${props.item.height}%` : undefined,
  '--map-marker-color': healthStatusColors[status.value],
  '--map-marker-fill': healthStatusStrokeColors[status.value],
}))

const markerClass = computed(() => ({
  'map-marker--active': props.active,
  'map-marker--dot': props.appearance === 'dot',
  // 값 없이 라벨만 있으면 가운데 정렬
  'map-marker--label-only': props.item.count === undefined,
}))

const isAccentStatus = computed(
  () => props.active || status.value === 'warning' || status.value === 'alert',
)

const labelColor = computed(() =>
  isAccentStatus.value ? 'var(--map-marker-color)' : 'var(--color-neutral-black)',
)

const countColor = computed(() => 'var(--map-marker-color)')
</script>

<style scoped lang="scss">
.map-marker {
  position: absolute;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  min-height: 24px;
  height: 38px;
  padding: 8px 10px;
  // 평소엔 흰 바탕 + 상태색 테두리, 선택했을 때만 상태 연한색으로 채운다.
  background-color: var(--color-neutral-white);
  border: 1px solid var(--map-marker-color);
  border-radius: 8px;
  cursor: pointer;

  &--label-only {
    justify-content: center;
  }

  &--active {
    background-color: var(--map-marker-fill);
  }

  &--dot {
    box-sizing: border-box;
    min-width: 16px;
    min-height: 16px;
    padding: 0;
    background-color: var(--map-marker-color);
    border: 2px solid var(--color-neutral-white);
    border-radius: 50%;
    box-shadow: 0 0 0 1px var(--map-marker-color);
    transform: translate(-50%, -50%);

    &:hover,
    &:focus-visible,
    &.map-marker--active {
      z-index: 2;
      outline: 2px solid var(--map-marker-color);
      outline-offset: 3px;
    }
  }
}
</style>
