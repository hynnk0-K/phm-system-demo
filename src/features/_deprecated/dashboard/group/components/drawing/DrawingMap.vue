<template>
  <div class="drawing-map-frame">
    <AppButton
      class="drawing-map-frame__nav"
      variant="text"
      size="xs"
      icon
      :disabled="!canMovePrev"
      aria-label="이전 도면"
      @click="movePrev"
    >
      <Icon name="chevron_left" :size="32" color="var(--color-neutral-gray-500)" />
    </AppButton>

    <div ref="viewportRef" class="drawing-map-frame__viewport">
      <div v-if="loading || previewLoading" class="drawing-map-frame__state">
        <AppSkeleton :rows="4" />
      </div>

      <div v-else-if="!currentImage" class="drawing-map-frame__state">
        <Typography variant="body-md-m" color="var(--color-neutral-gray-500)">
          등록된 도면이 없습니다.
        </Typography>
      </div>

      <div v-else-if="!previewUrl" class="drawing-map-frame__state">
        <Typography variant="body-md-m" color="var(--color-neutral-gray-500)">
          도면 이미지를 불러오지 못했습니다.
        </Typography>
      </div>

      <template v-else>
        <div ref="mapRef" class="drawing-map" :style="canvasStyle">
          <img
            class="drawing-map__image"
            :src="previewUrl"
            alt=""
            aria-hidden="true"
            @load="handleImageLoad"
          />

          <DrawingMapControls
            v-for="item in mapItems"
            :key="item.id"
            :item="item"
            :active="isWidgetOpen(item.id)"
            @click="toggleDetailCard(item)"
          />
        </div>
        <DrawingWidget
          v-for="detail in openWidgets"
          v-show="showWidgets"
          :key="detail.id"
          :detail="detail"
          :container-element="viewportRef"
          @close="closeWidget(detail.id)"
        />
      </template>
    </div>

    <AppButton
      class="drawing-map-frame__nav"
      variant="text"
      size="xs"
      icon
      :disabled="!canMoveNext"
      aria-label="다음 도면"
      @click="moveNext"
    >
      <Icon name="chevron_right" :size="32" color="var(--color-neutral-gray-500)" />
    </AppButton>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import {
  type DiagTypeSensorStatusResponse,
  getProcessArea,
  type PlantMapAreaResponse,
  type PlantMapImageResponse,
  type ProcessAreaResponse,
} from '@/apis/dashboard/dashboardApi'
import { downloadFile } from '@/apis/files/fileApi'
import { AppButton, AppSkeleton, Icon, Typography } from '@/components/app'
import { useFileObjectUrlCache } from '@/composables/useFileObjectUrlCache'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'

import DrawingMapControls from './DrawingMapControls.vue'
import DrawingWidget from './DrawingWidget.vue'
import type {
  DrawingMapItem,
  DrawingStationMetric,
  DrawingStationMetricSegment,
  DrawingStationStat,
  DrawingWidgetDetail,
} from './types'

const props = withDefaults(
  defineProps<{
    activeIndex?: number
    images?: PlantMapImageResponse[]
    loading?: boolean
    showWidgets?: boolean
  }>(),
  {
    activeIndex: 0,
    images: () => [],
    loading: false,
    showWidgets: true,
  },
)

const emit = defineEmits<{
  (event: 'update:activeIndex', value: number): void
}>()

const defaultImageRatio = 1200 / 588
const viewportRef = ref<HTMLElement | null>(null)
const mapRef = ref<HTMLElement | null>(null)
const openWidgets = ref<DrawingWidgetDetail[]>([])
const previewUrl = ref<string>()
const previewLoading = ref(false)
const imageRatio = ref(defaultImageRatio)
const viewportSize = ref({ width: 0, height: 0 })
let resizeObserver: ResizeObserver | undefined
let previewRequestSequence = 0

const { getObjectUrl, revokeExcept } = useFileObjectUrlCache()

const safeActiveIndex = computed(() =>
  clamp(props.activeIndex, 0, Math.max(props.images.length - 1, 0)),
)

const currentImage = computed(() => props.images[safeActiveIndex.value])
const currentFileId = computed(() => currentImage.value?.fileId)
const canMovePrev = computed(() => safeActiveIndex.value > 0)
const canMoveNext = computed(() => safeActiveIndex.value < props.images.length - 1)

const canvasSize = computed(() => {
  if (viewportSize.value.width <= 0 || viewportSize.value.height <= 0) {
    return { width: 0, height: 0 }
  }

  const viewportRatio = viewportSize.value.width / viewportSize.value.height
  if (viewportRatio > imageRatio.value) {
    return {
      width: viewportSize.value.height * imageRatio.value,
      height: viewportSize.value.height,
    }
  }

  return {
    width: viewportSize.value.width,
    height: viewportSize.value.width / imageRatio.value,
  }
})

const canvasStyle = computed(() => ({
  width: `${canvasSize.value.width}px`,
  height: `${canvasSize.value.height}px`,
}))

const mapItems = computed<DrawingMapItem[]>(() =>
  (currentImage.value?.areas ?? []).map((area, index) => createMapItem(area, index)),
)

const createWidgetDetail = (
  item: DrawingMapItem,
  processArea: ProcessAreaResponse,
): DrawingWidgetDetail => {
  const map = mapRef.value
  const viewport = viewportRef.value
  const mapWidth = map?.clientWidth ?? 0
  const mapHeight = map?.clientHeight ?? 0
  const mapLeft = map && viewport ? map.offsetLeft : 0
  const mapTop = map && viewport ? map.offsetTop : 0

  return {
    id: item.id,
    title: item.name,
    stats: createStationStats(processArea),
    metrics: createStationMetrics(processArea),
    initialX: Math.round(
      mapLeft + (mapWidth * (item.initialCardX ?? Math.min(item.x + 4, 64))) / 100,
    ),
    initialY: Math.round(
      mapTop + (mapHeight * (item.initialCardY ?? Math.max(item.y - 6, 3))) / 100,
    ),
  }
}

const isWidgetOpen = (id: string) => openWidgets.value.some((detail) => detail.id === id)

const closeWidget = (id: string) => {
  openWidgets.value = openWidgets.value.filter((detail) => detail.id !== id)
}

const toggleDetailCard = async (item: DrawingMapItem) => {
  if (!props.showWidgets) {
    return
  }

  if (isWidgetOpen(item.id)) {
    closeWidget(item.id)
    return
  }

  const linkId = item.linkId
  if (linkId === undefined) {
    return
  }

  const processArea = await callApi(() => getProcessArea(linkId), {
    errorToast: { text: '공정 영역 정보를 불러오지 못했습니다.' },
  })

  if (!processArea || isWidgetOpen(item.id)) {
    return
  }

  openWidgets.value = [...openWidgets.value, createWidgetDetail(item, processArea)]
}

const movePrev = () => {
  if (canMovePrev.value) {
    emit('update:activeIndex', safeActiveIndex.value - 1)
  }
}

const moveNext = () => {
  if (canMoveNext.value) {
    emit('update:activeIndex', safeActiveIndex.value + 1)
  }
}

const handleImageLoad = (event: Event) => {
  if (!(event.currentTarget instanceof HTMLImageElement)) {
    return
  }

  const image = event.currentTarget
  if (image.naturalWidth > 0 && image.naturalHeight > 0) {
    imageRatio.value = image.naturalWidth / image.naturalHeight
  }
}

function createMapItem(area: PlantMapAreaResponse, index: number): DrawingMapItem {
  return {
    id: createAreaId(area, index),
    name: area.title ?? `마커 ${index + 1}`,
    count: area.count ?? undefined,
    x: area.areaPositionX ?? 0,
    y: area.areaPositionY ?? 0,
    width: area.areaSizeWidth ?? 12,
    height: area.areaSizeHeight ?? 6,
    status: normalizeHealthStatus(area.status),
    linkId: area.linkId,
  }
}

function createAreaId(area: PlantMapAreaResponse, index: number): string {
  if (area.id !== undefined) {
    return `area-${area.id}`
  }

  if (area.linkId !== undefined) {
    return `${area.linkType ?? 'link'}-${area.linkId}`
  }

  return `area-index-${index}`
}

function createStationStats(processArea: ProcessAreaResponse): DrawingStationStat[] {
  const summary = summarizeDiagTypeCounts(processArea.byDiagType ?? [])

  return [
    { label: '총 Sensor Count', value: String(summary.total) },
    { label: 'Normal Count', value: String(summary.normal) },
    { label: 'Warning Count', value: String(summary.warning) },
    { label: 'Alert Count', value: String(summary.alert) },
    { label: 'Offline Count', value: String(summary.offline) },
    { label: 'Noti Count', value: String(processArea.noti?.length ?? 0) },
  ]
}

function createStationMetrics(processArea: ProcessAreaResponse): DrawingStationMetric[] {
  return (processArea.byDiagType ?? []).map((item, index) => ({
    id: item.diagTypeCode ?? `diag-${index}`,
    name: item.diagTypeCode ?? `진단유형 ${index + 1}`,
    segments: createMetricSegments(item),
  }))
}

function createMetricSegments(
  item: DiagTypeSensorStatusResponse,
): DrawingStationMetric['segments'] {
  const segments: DrawingStationMetricSegment[] = [
    { value: item.normalCount ?? 0, status: 'normal' },
    { value: item.warningCount ?? 0, status: 'warning' },
    { value: item.alertCount ?? 0, status: 'alert' },
    { value: item.offlineCount ?? 0, status: 'offline' },
  ]

  return segments.filter((segment) => segment.value > 0)
}

function summarizeDiagTypeCounts(items: DiagTypeSensorStatusResponse[]) {
  return items.reduce(
    (summary, item) => ({
      total: summary.total + (item.totalCount ?? 0),
      normal: summary.normal + (item.normalCount ?? 0),
      warning: summary.warning + (item.warningCount ?? 0),
      alert: summary.alert + (item.alertCount ?? 0),
      offline: summary.offline + (item.offlineCount ?? 0),
    }),
    { total: 0, normal: 0, warning: 0, alert: 0, offline: 0 },
  )
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function updateViewportSize(entry: ResizeObserverEntry): void {
  viewportSize.value = {
    width: entry.contentRect.width,
    height: entry.contentRect.height,
  }
}

onMounted(() => {
  if (!viewportRef.value) {
    return
  }

  resizeObserver = new ResizeObserver((entries) => {
    const firstEntry = entries[0]
    if (firstEntry) {
      updateViewportSize(firstEntry)
    }
  })
  resizeObserver.observe(viewportRef.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

watch(
  () => props.images,
  (images) => {
    const fileIds = images.map((image) => image.fileId).filter(isNumber)
    revokeExcept(fileIds)

    if (props.activeIndex >= images.length) {
      emit('update:activeIndex', Math.max(images.length - 1, 0))
    }
  },
)

watch(
  currentFileId,
  async (fileId) => {
    previewRequestSequence += 1
    const sequence = previewRequestSequence
    previewUrl.value = undefined
    imageRatio.value = defaultImageRatio
    openWidgets.value = []

    if (!fileId) {
      return
    }

    previewLoading.value = true
    const objectUrl = await getObjectUrl(fileId, () =>
      callApi(() => downloadFile(fileId), { errorToast: false }),
    )
    previewLoading.value = false

    if (sequence !== previewRequestSequence) {
      return
    }

    previewUrl.value = objectUrl
  },
  { immediate: true },
)

function isNumber(value: number | undefined): value is number {
  return value !== undefined
}
</script>

<style scoped lang="scss">
.drawing-map-frame {
  display: flex;
  align-items: stretch;
  justify-content: center;
  flex: 1 1 auto;
  gap: 8px;
  width: 100%;
  min-height: 0;

  &__nav {
    align-self: center;
    flex: 0 0 32px;
    color: var(--color-neutral-gray-500);
  }

  &__viewport {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background-color: var(--color-secondary-navy-200);
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }

  &__state {
    display: flex;
    align-items: center;
    justify-content: center;
    width: min(420px, 100%);
    padding: 24px;
  }
}

.drawing-map {
  position: relative;
  flex: 0 0 auto;
  overflow: hidden;
  background-color: var(--color-neutral-white);

  &__image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}
</style>
