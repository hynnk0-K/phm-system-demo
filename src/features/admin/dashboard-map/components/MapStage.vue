<template>
  <div class="map-stage" :class="{ 'map-stage--carousel': total > 1 }">
    <AppButton
      v-if="total > 1"
      class="map-stage__nav"
      variant="ghost"
      icon
      :width="32"
      :disabled="!navigable"
      aria-label="이전 도면"
      @click="goPrev"
    >
      <Icon name="chevron_left" :size="32" color="var(--color-neutral-gray-500)" />
    </AppButton>

    <div
      role="button"
      class="map-stage__stage"
      :class="{
        'map-stage__stage--disabled': !targetId,
        'map-stage__stage--clickable': canUploadFromStage,
        'map-stage__stage--with-preview': total > 0,
      }"
      :tabindex="canUploadFromStage ? 0 : -1"
      :aria-disabled="!canUploadFromStage"
      @click="openUploadFromStage"
      @keydown.enter="openUploadFromStage"
      @keydown.space.prevent="openUploadFromStage"
      @dragover.prevent
      @drop.prevent="handleDrop"
    >
      <div v-if="total > 0" class="map-stage__head">
        <Typography
          class="map-stage__guide"
          variant="body-lg-m"
          as="span"
          color="var(--color-neutral-white)"
        >
          그룹 사이즈 및 위치를 조정하세요
        </Typography>

        <div class="map-stage__count">
          <Typography variant="body-md-m" color="var(--color-neutral-white)">
            {{ activeIndex + 1 }}/{{ total }}
          </Typography>
        </div>
      </div>

      <div ref="canvasViewportRef" class="map-stage__canvas-viewport">
        <Transition :name="slideDirection">
          <div :key="activeIndex" class="map-stage__slide">
            <div ref="canvasRef" class="map-stage__canvas" :style="canvasStyle">
              <img
                v-if="previewUrl"
                class="map-stage__preview"
                :src="previewUrl"
                :alt="drawingName || '도면 이미지'"
                draggable="false"
                @load="handlePreviewLoad"
                @dragstart.prevent
              />
              <AppSkeleton
                v-else-if="previewLoading || listLoading"
                variant="image"
                class="map-stage__skeleton"
                aria-busy="true"
              />
              <div v-else class="map-stage__empty">
                <Icon
                  :name="isEmptyError ? 'error_outline' : 'description'"
                  :size="32"
                  :color="isEmptyError ? 'var(--color-system-red-500)' : 'var(--color-primary-500)'"
                />
                <Typography
                  variant="title-lg"
                  as="span"
                  :color="isEmptyError ? 'var(--color-system-red-500)' : 'var(--color-primary-500)'"
                >
                  {{ emptyMessage }}
                </Typography>
              </div>

              <div v-if="previewUrl && markers.length" class="map-stage__overlays">
                <button
                  v-for="marker in markers"
                  :key="marker.key"
                  type="button"
                  class="map-stage__overlay"
                  :class="{ 'map-stage__overlay--active': marker.linkId === activeMarkerLinkId }"
                  :style="markerStyle(marker)"
                  :aria-label="`${marker.title} 마커 위치 조정`"
                  :data-marker-link-id="marker.linkId"
                  @click.stop="emit('update:activeMarkerLinkId', marker.linkId)"
                >
                  <Typography variant="body-xs-b" as="span" color="inherit" ellipsis>
                    {{ marker.title }}
                  </Typography>
                  <span class="map-stage__overlay-grip" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </div>

    <AppButton
      v-if="total > 1"
      class="map-stage__nav"
      variant="ghost"
      icon
      :width="32"
      :disabled="!navigable"
      aria-label="다음 도면"
      @click="goNext"
    >
      <Icon name="chevron_right" :size="32" color="var(--color-neutral-gray-500)" />
    </AppButton>
  </div>
</template>

<script setup lang="ts">
import interact from 'interactjs'
import type { CSSProperties } from 'vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { AppButton, AppSkeleton, Icon, Typography } from '@/components/app'

import type { MapMarker } from '../types'

interface MarkerDragEvent {
  target: EventTarget | null
  dx: number
  dy: number
}

interface MarkerResizeEvent {
  target: EventTarget | null
  rect: {
    width: number
    height: number
  }
  deltaRect: {
    left: number
    top: number
  }
}

const DEFAULT_CANVAS_RATIO = 16 / 9

type MapStageSlide = 'map-stage-slide-next' | 'map-stage-slide-prev' | 'map-stage-none'

const props = defineProps<{
  targetId?: number
  previewUrl?: string
  previewLoading?: boolean
  drawingName: string
  markers: MapMarker[]
  activeMarkerLinkId?: number
  activeIndex: number
  total: number
  navigable: boolean
  uploading: boolean
  listLoading?: boolean
  loadError?: boolean
}>()

const emit = defineEmits<{
  'update:markers': [markers: MapMarker[]]
  'update:activeMarkerLinkId': [linkId: number | undefined]
  prev: []
  next: []
  upload: []
  'drop-file': [file: File]
}>()

const canvasViewportRef = ref<HTMLElement>()
const canvasRef = ref<HTMLElement>()
const canvasRatio = ref(DEFAULT_CANVAS_RATIO)
const canvasSize = ref({
  width: 0,
  height: 0,
})
// 도면 전환 슬라이드 방향. 'map-stage-none'은 애니메이션 없이 즉시 교체
const slideDirection = ref<MapStageSlide>('map-stage-none')
// prev/next 버튼으로 인한 이동인지 표시 — 업로드/삭제 등 프로그램적 인덱스 변경과 구분
let pendingNavigation: 'next' | 'prev' | null = null

let markerInteractable: ReturnType<typeof interact> | undefined
let canvasResizeObserver: ResizeObserver | undefined

const canUploadFromStage = computed(() =>
  Boolean(
    props.targetId &&
    props.total === 0 &&
    !props.previewUrl &&
    !props.uploading &&
    !props.loadError,
  ),
)
// 도면 목록 로드 실패(loadError) 또는 도면은 있으나 이미지 미표시(total>0) = 에러 안내
const isEmptyError = computed(() => props.loadError || props.total > 0)
const emptyMessage = computed(() => {
  if (props.total > 0) return '도면 이미지를 불러오지 못했습니다'
  if (props.loadError) return '도면 정보를 불러오지 못했습니다'
  return '도면을 업로드하세요'
})
const canvasStyle = computed<CSSProperties>(() => ({
  width: `${canvasSize.value.width}px`,
  height: `${canvasSize.value.height}px`,
}))

watch(
  [() => props.previewUrl, () => props.markers.length],
  () => {
    setupMarkerInteractions().catch(reportInteractionError)
  },
  { flush: 'post' },
)

watch(
  () => props.previewUrl,
  (previewUrl) => {
    if (previewUrl) return
    canvasRatio.value = DEFAULT_CANVAS_RATIO
    updateCanvasSize()
  },
)

// prev/next 버튼 이동만 슬라이드 애니메이션, 그 외(업로드/삭제/초기 로드)는 즉시 교체
watch(
  () => props.activeIndex,
  (newIndex, oldIndex) => {
    if (newIndex === oldIndex) return

    if (pendingNavigation === 'next') {
      slideDirection.value = 'map-stage-slide-next'
    } else if (pendingNavigation === 'prev') {
      slideDirection.value = 'map-stage-slide-prev'
    } else {
      slideDirection.value = 'map-stage-none'
    }

    pendingNavigation = null
  },
)

function goPrev(): void {
  pendingNavigation = 'prev'
  emit('prev')
}

function goNext(): void {
  pendingNavigation = 'next'
  emit('next')
}

onMounted(() => {
  canvasResizeObserver = new ResizeObserver(updateCanvasSize)

  if (canvasViewportRef.value) {
    canvasResizeObserver.observe(canvasViewportRef.value)
  }

  updateCanvasSize()
})

onBeforeUnmount(() => {
  canvasResizeObserver?.disconnect()
  destroyMarkerInteractions()
})

function openUploadFromStage(): void {
  if (!canUploadFromStage.value) {
    return
  }

  emit('upload')
}

function handleDrop(event: DragEvent): void {
  if (!props.targetId || props.uploading) {
    return
  }

  const file = event.dataTransfer?.files[0]

  if (!file) {
    return
  }

  emit('drop-file', file)
}

function handlePreviewLoad(event: Event): void {
  const image = event.currentTarget

  if (
    !(image instanceof HTMLImageElement) ||
    image.naturalWidth === 0 ||
    image.naturalHeight === 0
  ) {
    return
  }

  canvasRatio.value = image.naturalWidth / image.naturalHeight
  updateCanvasSize()
}

function markerStyle(marker: MapMarker): CSSProperties {
  return {
    left: `${marker.areaPositionX}%`,
    top: `${marker.areaPositionY}%`,
    width: `${marker.areaSizeWidth}%`,
    height: `${marker.areaSizeHeight}%`,
  }
}

function updateCanvasSize(): void {
  const viewport = canvasViewportRef.value

  if (!viewport) {
    return
  }

  const rect = viewport.getBoundingClientRect()

  if (rect.width === 0 || rect.height === 0) {
    return
  }

  let width = rect.width
  let height = width / canvasRatio.value

  if (height > rect.height) {
    height = rect.height
    width = height * canvasRatio.value
  }

  canvasSize.value = {
    width: Math.floor(width),
    height: Math.floor(height),
  }
}

async function setupMarkerInteractions(): Promise<void> {
  await nextTick()
  destroyMarkerInteractions()

  if (!props.previewUrl || props.markers.length === 0) {
    return
  }

  markerInteractable = interact('.map-stage__overlay')
    .draggable({
      listeners: {
        move: handleMarkerDrag,
      },
      modifiers: [
        interact.modifiers.restrictRect({
          restriction: 'parent',
        }),
      ],
    })
    .resizable({
      // 우하단 그립에서만 리사이즈 → 본체는 항상 드래그(이동) 가능. 작은 마커에서 이동 영역이 사라지는 문제 방지
      edges: {
        top: false,
        left: false,
        right: '.map-stage__overlay-grip',
        bottom: '.map-stage__overlay-grip',
      },
      listeners: {
        move: handleMarkerResize,
      },
      modifiers: [
        interact.modifiers.restrictEdges({
          outer: 'parent',
        }),
        interact.modifiers.restrictSize({
          min: {
            width: 24,
            height: 18,
          },
        }),
      ],
    })
}

function destroyMarkerInteractions(): void {
  markerInteractable?.unset()
  markerInteractable = undefined
}

function handleMarkerDrag(event: MarkerDragEvent): void {
  const marker = findMarkerByTarget(event.target)
  const canvas = canvasRef.value

  if (!marker || !canvas) {
    return
  }

  const rect = canvas.getBoundingClientRect()
  updateMarker(marker.linkId, (draft) => {
    draft.areaPositionX = clampPercent(
      draft.areaPositionX + (event.dx / rect.width) * 100,
      0,
      100 - draft.areaSizeWidth,
    )
    draft.areaPositionY = clampPercent(
      draft.areaPositionY + (event.dy / rect.height) * 100,
      0,
      100 - draft.areaSizeHeight,
    )
    return draft
  })
  emit('update:activeMarkerLinkId', marker.linkId)
}

function handleMarkerResize(event: MarkerResizeEvent): void {
  const marker = findMarkerByTarget(event.target)
  const canvas = canvasRef.value

  if (!marker || !canvas) {
    return
  }

  const rect = canvas.getBoundingClientRect()
  updateMarker(marker.linkId, (draft) => {
    const nextWidth = (event.rect.width / rect.width) * 100
    const nextHeight = (event.rect.height / rect.height) * 100
    const nextX = draft.areaPositionX + (event.deltaRect.left / rect.width) * 100
    const nextY = draft.areaPositionY + (event.deltaRect.top / rect.height) * 100

    draft.areaSizeWidth = clampPercent(nextWidth, 1, 100 - draft.areaPositionX)
    draft.areaSizeHeight = clampPercent(nextHeight, 1, 100 - draft.areaPositionY)
    draft.areaPositionX = clampPercent(nextX, 0, 100 - draft.areaSizeWidth)
    draft.areaPositionY = clampPercent(nextY, 0, 100 - draft.areaSizeHeight)

    return draft
  })
  emit('update:activeMarkerLinkId', marker.linkId)
}

function updateMarker(linkId: number, update: (marker: MapMarker) => MapMarker): void {
  emit(
    'update:markers',
    props.markers.map((marker) => (marker.linkId === linkId ? update({ ...marker }) : marker)),
  )
}

function findMarkerByTarget(target: EventTarget | null): MapMarker | undefined {
  if (!(target instanceof HTMLElement)) {
    return undefined
  }

  const markerLinkId = Number(target.dataset.markerLinkId)
  if (!Number.isFinite(markerLinkId)) {
    return undefined
  }

  return props.markers.find((marker) => marker.linkId === markerLinkId)
}

function clampPercent(value: number, min: number, max: number): number {
  return Math.min(Math.max(Number(value.toFixed(2)), min), max)
}

function reportInteractionError(error: unknown): void {
  console.error(error)
}
</script>

<style scoped lang="scss">
.map-stage {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;

  &--carousel {
    grid-template-columns: 32px minmax(0, 1fr) 32px;
    gap: 10px;
  }

  &__nav {
    flex: 0 0 auto;
  }

  &__stage {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    background-color: var(--color-neutral-white);
    border: 1px dashed var(--color-border);
    border-radius: 8px;
    cursor: default;

    &--disabled {
      cursor: not-allowed;
    }

    &--clickable {
      cursor: pointer;
    }

    &--with-preview {
      gap: 16px;
      padding: 18px;
      background-color: var(--color-neutral-gray-600);
    }
  }

  &__head {
    flex: 0 0 auto;
    width: 100%;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 16px;
  }

  &__guide {
    grid-column: 2;
    text-align: center;
  }

  &__count {
    grid-column: 3;
    justify-self: end;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    height: 28px;
    padding: 0 12px;
    background: rgb(0 0 0 / 60%);
    border-radius: 16px;
  }

  &__canvas-viewport {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  &__slide {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__canvas {
    position: relative;
    flex: 0 0 auto;
    overflow: hidden;
    background-color: var(--color-neutral-white);
  }

  &__preview {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    user-select: none;
    // 윈도우 등에서 이미지 꾹 눌러 끌면 캐러셀/마커 조작과 충돌 → 네이티브 드래그 차단
    -webkit-user-drag: none;
  }

  &__empty {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background-color: var(--color-neutral-white);
  }

  &__skeleton {
    position: absolute;
    inset: 0;
  }

  &__overlays {
    position: absolute;
    inset: 0;
  }

  &__overlay {
    position: absolute;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 24px;
    min-height: 18px;
    padding: 3px 5px;
    color: var(--color-system-success-500);
    background: var(--color-neutral-white);
    border: 1px solid var(--color-system-success-500);
    border-radius: 8px;
    cursor: grab;
    touch-action: none;

    &:active {
      cursor: grabbing;
    }

    &--active {
      color: var(--color-primary-500);
      border-color: var(--color-primary-500);
      box-shadow: 0 0 0 2px rgb(28 99 205 / 16%);
    }
  }

  // 우하단 리사이즈 그립 — 이 영역에서만 크기 조절 커서/동작
  &__overlay-grip {
    position: absolute;
    right: 0;
    bottom: 0;
    display: block;
    width: 14px;
    height: 14px;
    cursor: nwse-resize;
    touch-action: none;

    &::after {
      content: '';
      position: absolute;
      right: 3px;
      bottom: 3px;
      width: 8px;
      height: 8px;
      border-right: 2px solid currentColor;
      border-bottom: 2px solid currentColor;
      opacity: 0.8;
    }
  }
}

// 도면 전환 슬라이드 — 다음: 새 도면 오른쪽→가운데, 이전 도면 가운데→왼쪽
.map-stage-slide-next-enter-active,
.map-stage-slide-next-leave-active,
.map-stage-slide-prev-enter-active,
.map-stage-slide-prev-leave-active {
  transition: transform 0.3s ease;
}

.map-stage-slide-next-enter-from {
  transform: translateX(100%);
}

.map-stage-slide-next-leave-to {
  transform: translateX(-100%);
}

// 이전 이동: 반대 방향
.map-stage-slide-prev-enter-from {
  transform: translateX(-100%);
}

.map-stage-slide-prev-leave-to {
  transform: translateX(100%);
}
</style>
