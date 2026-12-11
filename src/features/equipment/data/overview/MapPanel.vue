<template>
  <ContentSection class="map-panel">
    <!-- 헤더: 설비명 · 도면명 (n/총) -->
    <template #header-left>
      <div class="map-panel__location">
        <Typography variant="body-md-sb" color="var(--color-neutral-gray-900)" nowrap>
          {{ equipmentName || '설비 도면' }}
        </Typography>
        <template v-if="activeImage">
          <span class="map-panel__dot" aria-hidden="true" />
          <Typography variant="body-md-m" color="var(--color-primary-500)" nowrap>
            {{ activeImageTitle }}
          </Typography>
          <Typography variant="body-md-m" color="var(--color-neutral-gray-600)" nowrap>
            (<Typography as="span" variant="body-md-m" color="var(--color-primary-500)">
              {{ activeIndex + 1 }}
            </Typography>
            /{{ mapImages.length }})
          </Typography>
        </template>
      </div>
    </template>

    <!-- 대시보드 도면(DrawingMap)과 같이 도면 양옆에 이전/다음 화살표를 둔다. 도면이 2장 이상일 때만. -->
    <div class="map-panel__frame">
      <AppButton
        v-if="hasMultipleImages"
        class="map-panel__nav"
        variant="text"
        size="xs"
        icon
        aria-label="이전 도면"
        @click="goPrev"
      >
        <Icon name="chevron_left" :size="32" color="var(--color-neutral-gray-500)" />
      </AppButton>

      <div class="map-panel__stage">
        <AppSkeleton v-if="loading || previewLoading" variant="image" />
        <!-- 마커 좌표가 이미지 기준 백분율이라, 이미지와 정확히 같은 박스(canvas)를 기준으로 배치한다 -->
        <div
          v-else-if="previewUrl"
          class="map-panel__canvas"
          :style="{ aspectRatio: String(imageRatio) }"
        >
          <img
            class="map-panel__image"
            :src="previewUrl"
            :alt="activeImage?.title ?? '설비 도면'"
            @load="handleImageLoad"
          />
          <AppPopover
            v-for="marker in activeMarkers"
            :key="marker.item.id"
            trigger="hover"
            placement="top"
            :show-after="150"
          >
            <template #reference>
              <MapMarker
                :item="marker.item"
                appearance="dot"
                :active="marker.area.linkId === selectedLinkId"
                @click="emit('select', marker.area)"
              />
            </template>
            <div class="map-panel__marker-info">
              <Typography variant="label-md-b">{{ marker.item.name }}</Typography>
            </div>
          </AppPopover>
        </div>
        <MapEmptyState v-else :text="emptyText" />
      </div>

      <AppButton
        v-if="hasMultipleImages"
        class="map-panel__nav"
        variant="text"
        size="xs"
        icon
        aria-label="다음 도면"
        @click="goNext"
      >
        <Icon name="chevron_right" :size="32" color="var(--color-neutral-gray-500)" />
      </AppButton>
    </div>
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  getPlantMapMarkers,
  type PlantMapAreaResponse,
  type PlantMapMarkerParams,
} from '@/apis/dashboard/dashboardApi'
import { getMapImageList, type MapImageResponse } from '@/apis/mapImages/mapImageApi'
import { AppButton, AppPopover, AppSkeleton, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { MapEmptyState, MapMarker, type MapMarkerItem } from '@/components/common/map'
import { useMapImagePreview } from '@/composables/useMapImagePreview'
import { useMapNodeTreeOptions } from '@/composables/useMapNodeTreeOptions'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'

/**
 * 선택된 설비의 도면(map-images targetType='E')을 조회해 보여주는 읽기 전용 패널.
 * 도면이 여러 장이면 헤더 우측 화살표로 순환 이동한다.
 */
const props = defineProps<{
  equipmentId?: number
  // 마커 조회 필터 (조회 시점의 값). 설비/필터가 바뀌면 마커를 다시 받는다.
  markerParams?: PlantMapMarkerParams
  // 선택된 마커(센서 ID) 강조용
  selectedLinkId?: number
}>()

const emit = defineEmits<{
  select: [area: PlantMapAreaResponse]
}>()

const mapImages = ref<MapImageResponse[]>([])
const markers = ref<PlantMapAreaResponse[]>([])
// 마커 좌표(%)의 기준이 되는 이미지 비율. 로드 후 실제 값으로 교체한다.
const imageRatio = ref(16 / 9)
const activeIndex = ref(0)
// 도면 목록 조회 중 (이 설비에 어떤 도면이 있는지 모르는 단계)
const loading = ref(false)
// 설비명은 필터와 같은 맵 노드 트리(store 캐시)에서 가져온다.
const { equipmentOptions } = useMapNodeTreeOptions({ includeEquipment: true })

const activeImage = computed(() => mapImages.value[activeIndex.value])
const hasMultipleImages = computed(() => mapImages.value.length > 1)

// 활성 도면의 이미지 파일 → 표시용 ObjectURL (다운로드/캐시/경합 처리는 컴포저블이 담당)
const { previewUrl, previewLoading } = useMapImagePreview({
  images: () => mapImages.value,
  fileId: () => activeImage.value?.fileId,
})

const equipmentName = computed(() => {
  const targetId = props.equipmentId
  if (!targetId) return ''
  return equipmentOptions().find((option) => option.value === String(targetId))?.label ?? ''
})

// 도면 제목이 없으면 순번으로 대체한다.
const activeImageTitle = computed(() => activeImage.value?.title || `도면${activeIndex.value + 1}`)

// 조회 실패는 callApi가 토스트로 알리므로, 빈 화면 문구는 미선택/미등록만 구분한다.
const emptyText = computed(() =>
  props.equipmentId ? '등록된 설비 도면이 없습니다.' : '설비를 선택한 뒤 조회하세요.',
)

// 현재 도면에 속한 마커만 표시한다. (응답은 여러 도면의 마커가 평탄화되어 온다)
const activeMarkers = computed<{ item: MapMarkerItem; area: PlantMapAreaResponse }[]>(() => {
  const imageId = activeImage.value?.id
  if (imageId === undefined) return []

  return markers.value
    .filter((area) => area.imageId === imageId)
    .map((area, index) => ({ area, item: toMarkerItem(area, index) }))
})

watch(() => props.equipmentId, loadImages, { immediate: true })
watch([() => props.equipmentId, () => props.markerParams], loadMarkers, { immediate: true })

function toMarkerItem(area: PlantMapAreaResponse, index: number): MapMarkerItem {
  // 이 화면은 마커에 값을 표시하지 않고 status 색상으로만 구분한다. (count 미사용)
  return {
    id: area.id !== undefined ? `area-${area.id}` : `area-index-${index}`,
    name: area.title ?? `마커 ${index + 1}`,
    x: area.areaPositionX ?? 0,
    y: area.areaPositionY ?? 0,
    width: area.areaSizeWidth ?? 12,
    height: area.areaSizeHeight ?? 6,
    status: normalizeHealthStatus(area.status),
    linkId: area.linkId,
  }
}

function handleImageLoad(event: Event): void {
  const image = event.currentTarget
  if (!(image instanceof HTMLImageElement) || image.naturalHeight === 0) return

  imageRatio.value = image.naturalWidth / image.naturalHeight
}

async function loadMarkers(): Promise<void> {
  const equipmentId = props.equipmentId
  if (!equipmentId) {
    markers.value = []
    return
  }

  const result = await callApi(() => getPlantMapMarkers(equipmentId, props.markerParams), {
    errorToast: { text: '설비 상태 데이터를 불러오지 못했습니다.' },
  })
  markers.value = result ?? []
}

async function loadImages(): Promise<void> {
  // 목록을 비우면 컴포저블이 쓰지 않는 이미지 blob을 정리한다.
  mapImages.value = []
  activeIndex.value = 0

  const targetId = props.equipmentId
  if (!targetId) return

  const result = await callApi(
    () =>
      getMapImageList({
        targetType: 'E',
        targetId,
        page: 0,
        size: 100,
        sort: ['sortOrder,asc', 'id,asc'],
      }),
    { loading, errorToast: { text: '설비 도면을 불러오지 못했습니다.' } },
  )

  mapImages.value = result?.data ?? []
}

// 도면이 2장 이상이면 끝에서 처음으로 순환 이동
function goPrev(): void {
  const count = mapImages.value.length
  if (count === 0) return
  activeIndex.value = (activeIndex.value - 1 + count) % count
}

function goNext(): void {
  const count = mapImages.value.length
  if (count === 0) return
  activeIndex.value = (activeIndex.value + 1) % count
}
</script>

<style scoped lang="scss">
.map-panel {
  &__marker-info {
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    overflow-wrap: anywhere;
  }

  &__location {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__dot {
    flex: 0 0 auto;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-400);
    border-radius: 50%;
  }

  // 화살표 | 도면 | 화살표 (DrawingMap의 drawing-map-frame과 같은 배치)
  &__frame {
    display: flex;
    align-items: stretch;
    justify-content: center;
    gap: 8px;
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  &__nav {
    align-self: center;
    flex: 0 0 32px;
  }

  &__stage {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 auto;
    min-width: 0;
    width: 100%;
    height: 100%;
    min-height: 0;
    overflow: hidden;
    background-color: var(--color-secondary-navy-200);
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }

  // 이미지 비율 그대로 stage 안에 맞춰지는 박스. 마커(%)의 좌표 기준이 된다.
  &__canvas {
    position: relative;
    max-width: 100%;
    max-height: 100%;
  }

  &__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
}
</style>
