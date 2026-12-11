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

    <div ref="viewportRef" class="drawing-map-frame__viewport" @click="closeAllWidgets">
      <!-- 백그라운드 새로고침(loading) 중에도 이미 그린 도면은 유지. 보여줄 이미지가 아직 없을 때만 스켈레톤 -->
      <div v-if="(loading || previewLoading) && !previewUrl" class="drawing-map-frame__skeleton">
        <AppSkeleton variant="image" />
      </div>

      <MapEmptyState v-else-if="!currentImage" text="등록된 도면이 없습니다." />

      <MapEmptyState v-else-if="!previewUrl" text="도면 이미지를 불러오지 못했습니다." />

      <template v-else>
        <div ref="mapRef" class="drawing-map" :style="canvasStyle">
          <img
            class="drawing-map__image"
            :src="previewUrl"
            alt=""
            aria-hidden="true"
            @load="handleImageLoad"
          />

          <MapMarker
            v-for="item in mapItems"
            :key="item.id"
            :item="item"
            :active="openWidgets.some((widget) => widget.item.id === item.id)"
            @click.stop="toggleWidget(item)"
          />
        </div>
        <TransitionGroup name="drawing-widget">
          <DrawingWidget
            v-for="widget in showWidgets ? openWidgets : []"
            :key="widget.item.id"
            :detail="widget.detail"
            :style="{ zIndex: widget.order }"
            :container-element="viewportRef"
            @pointerdown="focusWidget(widget.item.id)"
            @click.stop
            @close="closeWidget(widget.item.id)"
            @navigate="navigateToItem(widget.item)"
          />
        </TransitionGroup>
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
import { computed, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'

import {
  type DiagTypeSensorStatusResponse,
  getProcessArea,
  getStationUnits,
  type PlantMapAreaResponse,
  type PlantMapImageResponse,
  type ProcessAreaResponse,
} from '@/apis/dashboard/dashboardApi'
import { AppButton, AppSkeleton, Icon } from '@/components/app'
import { MapEmptyState, MapMarker, type MapMarkerItem } from '@/components/common/map'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { useMapImagePreview } from '@/composables/useMapImagePreview'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'

import DrawingWidget from './DrawingWidget.vue'
import type {
  DrawingStationMetric,
  DrawingStationMetricSegment,
  DrawingStationStat,
  DrawingWidgetDetail,
} from './types'
import { createUnitWidgetRows } from './unitWidget'

const props = withDefaults(
  defineProps<{
    activeIndex?: number
    images?: PlantMapImageResponse[]
    loading?: boolean
    showWidgets?: boolean
    // 외부 목록에서 선택한 노드 ID — 해당 마커의 팝업을 연다.
    activeLinkId?: number
    unitStatusWidget?: boolean
    // 호기 도면에서는 링크가 유닛 ID이므로 조회할 호기 ID를 별도로 받는다.
    widgetStationId?: number
  }>(),
  {
    activeIndex: 0,
    images: () => [],
    loading: false,
    showWidgets: true,
    activeLinkId: undefined,
    unitStatusWidget: false,
    widgetStationId: undefined,
  },
)

const emit = defineEmits<{
  (event: 'update:activeIndex', value: number): void
  (event: 'select-item', nodeId: number): void
}>()

const defaultImageRatio = 1200 / 588
// 위젯 초기 배치용 — DrawingWidget 의 width(398px)와 마커와의 간격(px)
const WIDGET_WIDTH = 398
const WIDGET_GAP = 8
const viewportRef = ref<HTMLElement | null>(null)
const mapRef = ref<HTMLElement | null>(null)
const openWidgets = ref<{ item: MapMarkerItem; detail: DrawingWidgetDetail; order: number }[]>([])
const pendingWidgetIds = new Set<string>()
let widgetGeneration = 0
let widgetOrder = 2
const imageRatio = ref(defaultImageRatio)
const viewportSize = ref({ width: 0, height: 0 })
let resizeObserver: ResizeObserver | undefined

const safeActiveIndex = computed(() =>
  clamp(props.activeIndex, 0, Math.max(props.images.length - 1, 0)),
)

const currentImage = computed(() => props.images[safeActiveIndex.value])
const currentFileId = computed(() => currentImage.value?.fileId)

// 활성 도면의 이미지 파일 → 표시용 ObjectURL (다운로드/캐시/경합 처리는 컴포저블이 담당)
const { previewUrl, previewLoading } = useMapImagePreview({
  images: () => props.images,
  fileId: () => currentFileId.value,
})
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

const mapItems = computed<MapMarkerItem[]>(() =>
  (currentImage.value?.areas ?? []).map((area, index) => createMapItem(area, index)),
)

const createWidgetDetail = (
  item: MapMarkerItem,
  processArea?: ProcessAreaResponse,
): DrawingWidgetDetail => {
  const map = mapRef.value
  const viewport = viewportRef.value
  const mapWidth = map?.clientWidth ?? 0
  const mapHeight = map?.clientHeight ?? 0
  const mapLeft = map && viewport ? map.offsetLeft : 0
  const mapTop = map && viewport ? map.offsetTop : 0
  const viewportWidth = viewport?.clientWidth ?? 0

  const markerLeft = mapLeft + (mapWidth * item.x) / 100
  const markerRight = mapLeft + (mapWidth * (item.x + (item.width ?? 0))) / 100
  const rightCandidate = markerRight + WIDGET_GAP
  const initialX =
    rightCandidate + WIDGET_WIDTH <= viewportWidth
      ? rightCandidate
      : Math.max(markerLeft - WIDGET_WIDTH - WIDGET_GAP, 0)

  return {
    id: item.id,
    title: item.name,
    stats: processArea ? createStationStats(processArea) : [],
    metrics: processArea ? createStationMetrics(processArea) : [],
    status: item.status,
    initialX: Math.round(initialX),
    initialY: Math.round(mapTop + (mapHeight * item.y) / 100),
  }
}

function focusWidget(id: string): void {
  const widget = openWidgets.value.find((widget) => widget.item.id === id)
  if (widget) widget.order = ++widgetOrder
}

function closeWidget(id: string): void {
  openWidgets.value = openWidgets.value.filter((widget) => widget.item.id !== id)
}

function closeAllWidgets(): void {
  widgetGeneration += 1
  pendingWidgetIds.clear()
  openWidgets.value = []
}

async function toggleWidget(item: MapMarkerItem): Promise<void> {
  if (openWidgets.value.some((widget) => widget.item.id === item.id)) {
    closeWidget(item.id)
    return
  }
  await openWidget(item)
}

// 클릭한 버튼의 팝업을 유지하며 다른 버튼도 독립적으로 열 수 있다.
//팝업 안 내용
async function openWidget(item: MapMarkerItem): Promise<void> {
  if (!props.showWidgets || item.linkId === undefined) return
  if (openWidgets.value.some((widget) => widget.item.id === item.id)) {
    focusWidget(item.id)
    return
  }
  if (pendingWidgetIds.has(item.id)) return
  const generation = widgetGeneration
  pendingWidgetIds.add(item.id)
  const detail = await loadWidgetDetail(item)
  if (generation !== widgetGeneration) return
  pendingWidgetIds.delete(item.id)
  if (!detail || !props.showWidgets) return
  openWidgets.value.push({ item, detail, order: ++widgetOrder })
}

// 호기 도면(unitStatusWidget)의 유닛 마커는 호기별 유닛 API를 사용한다.
// 메인라인·서브라인 도면은 getProcessArea(노드 id)로 진단타입별 센서 상태를 보여준다.
async function loadWidgetDetail(item: MapMarkerItem): Promise<DrawingWidgetDetail | undefined> {
  if (item.linkId === undefined) return
  // 초기화(수집 대기) 버튼은 보여줄 데이터가 없으므로 조회 없이 안내 팝업만 연다.
  if (item.status === 'init') return createWidgetDetail(item)
  const linkId = item.linkId
  if (props.unitStatusWidget) {
    const stationId = props.widgetStationId ?? linkId
    const result = await callApi(() => getStationUnits(stationId), { errorToast: false })
    if (!result) return
    const units =
      props.widgetStationId === undefined
        ? result.units
        : result.units?.filter((unit) => unit.unitNodeId === linkId)
    return {
      ...createWidgetDetail(item),
      title: props.widgetStationId === undefined ? (result.stationName ?? item.name) : item.name,
      units: createUnitWidgetRows({ ...result, units }),
    }
  }
  const result = await callApi(() => getProcessArea(linkId), { errorToast: false })
  return result ? createWidgetDetail(item, result) : undefined
}

// 열린 팝업만 갱신하고, 갱신 중 닫힌 팝업은 다시 열지 않는다.
async function refreshActiveWidgets(): Promise<void> {
  const generation = widgetGeneration
  await Promise.all(
    openWidgets.value.map(async (widget) => {
      // 도면이 갱신되며 버튼 상태(초기화 등)가 바뀌었을 수 있으니 최신 버튼 정보로 다시 만든다.
      const latestItem = mapItems.value.find((item) => item.id === widget.item.id) ?? widget.item
      const detail = await loadWidgetDetail(latestItem)
      if (generation !== widgetGeneration || !detail) return
      const current = openWidgets.value.find((entry) => entry === widget)
      if (current) current.detail = detail
    }),
  )
}

useAutoRefresh(refreshActiveWidgets)

// 페이지 이동은 팝업의 바로가기 버튼에서만 실행한다.
function navigateToItem(item: MapMarkerItem): void {
  if (item.linkId !== undefined) emit('select-item', item.linkId)
}

// 활성화 대기 중인 선택 노드. 선택 시 1회만 활성화
let pendingActivateLinkId: number | undefined

function activatePendingMarker(): void {
  if (pendingActivateLinkId === undefined) {
    return
  }

  const item = mapItems.value.find((mapItem) => mapItem.linkId === pendingActivateLinkId)
  if (item) {
    openWidget(item)
    pendingActivateLinkId = undefined
  }
}

// 서브라인 목록에서 선택한 노드 → 해당 도면으로 전환 후 팝업을 연다.
watch(
  () => props.activeLinkId,
  (linkId) => {
    if (linkId === undefined) {
      pendingActivateLinkId = undefined
      return
    }

    // 다른 층에 있으면 해당 층으로 전환
    const targetIndex = props.images.findIndex((image) =>
      (image.areas ?? []).some((area) => area.linkId === linkId),
    )
    if (targetIndex >= 0 && targetIndex !== safeActiveIndex.value) {
      emit('update:activeIndex', targetIndex)
    }

    // 현재 층에 있으면 즉시, 다른 층이면 전환 후 mapItems 갱신 시 활성화
    pendingActivateLinkId = linkId
    activatePendingMarker()
  },
)

// 층 전환으로 마커가 준비되면 대기 중이던 활성화만 완료 (재활성화 없음)
watch(mapItems, activatePendingMarker, { flush: 'post' })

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

function createMapItem(area: PlantMapAreaResponse, index: number): MapMarkerItem {
  return {
    id: createAreaId(area, index),
    // 도면 버튼에는 이름만 표시한다. (count를 넘기지 않으면 MapMarker가 라벨만 가운데 정렬로 그림)
    name: area.title ?? `마커 ${index + 1}`,
    x: area.areaPositionX ?? 0,
    y: area.areaPositionY ?? 0,
    width: area.areaSizeWidth ?? 12,
    height: area.areaSizeHeight ?? 6,
    status: normalizeHealthStatus(area.status),
    linkId: area.linkId, // 서브라인 id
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
    { label: '총 Noti Count', value: String(processArea.noti?.length ?? 0) },
    { label: '누적 조치 건수', value: String(summary.normal) },
    { label: '진단 정합성 NG건수', value: String(summary.alert) },
    { label: '총 Workorder Count', value: String(summary.total) },
    { label: '진단 정합성 OK건수', value: String(summary.warning) },
    { label: '누적 비가동 예방시간', value: `${summary.offline}h` },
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
  closeAllWidgets()
})

// KeepAlive로 페이지가 보관될 때도 팝업과 진행 중인 열기 요청을 초기화한다.
onDeactivated(() => {
  pendingActivateLinkId = undefined
  closeAllWidgets()
})

watch(
  () => props.images,
  (images) => {
    if (props.activeIndex >= images.length) {
      emit('update:activeIndex', Math.max(images.length - 1, 0))
    }
  },
)

// 도면이 바뀌면 비율/위젯을 초기화한다. (이미지 로딩은 useMapImagePreview 담당)
watch(currentFileId, () => {
  imageRatio.value = defaultImageRatio
  closeAllWidgets()
})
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

  &__skeleton {
    width: 100%;
    height: 100%;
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
