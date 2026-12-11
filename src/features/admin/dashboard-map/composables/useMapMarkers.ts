import { computed, ref, watch } from 'vue'

import {
  createMapArea,
  deleteMapAreas,
  getMapAreaList,
  type MapAreaRequest,
  type MapAreaResponse,
  updateMapArea,
} from '@/apis/mapAreas/mapAreaApi'
import type { MapImageResponse } from '@/apis/mapImages/mapImageApi'
import { callApi } from '@/utils/api/callApi'
import { toast } from '@/utils/toast'

import type { MapMarker } from '../types'

// 새 마커 기본 크기(%) — 도면 중앙에 배치 후 사용자가 드래그/리사이즈로 조정
const DEFAULT_MARKER_SIZE = { width: 20, height: 10 }

interface UseMapMarkersOptions {
  // 현재 활성 도면 — 새 마커의 imageId/배치 가능 여부 판단에 사용
  getCurrentMapImage: () => MapImageResponse | undefined
  // 현재 타깃(라인/스테이션/설비) id — 타깃 전체 도면의 등록 현황 조회에 사용
  getTargetId: () => number | undefined
  // 도면 대상 타입 (라인/스테이션 'S', 설비 'E')
  getTargetType: () => 'S' | 'E'
  // 마커 링크 타입 (라인/스테이션 하위 'MAP_NODE', 설비 하위 센서 'SENSOR')
  getLinkType: () => 'MAP_NODE' | 'SENSOR'
}

/**
 * 도면 위 버튼(마커) 편집 상태를 관리한다.
 * - 추가/제거/이동은 로컬 상태에만 반영하고, 실제 서버 반영은 persistAreas(저장 시점)에서 일괄 처리한다.
 */
export function useMapMarkers(options: UseMapMarkersOptions) {
  const markers = ref<MapMarker[]>([])
  const activeMarkerLinkId = ref<number>()
  // 타깃 전체 도면의 저장된 area (도면별 마커/등록 현황의 단일 출처)
  const targetAreas = ref<MapAreaResponse[]>([])
  // targetAreas 로딩 중 — 등록/미등록 판정 전까지 버튼을 중립으로 잡아 깜빡임 방지
  const areasLoading = ref(false)
  // 제거된 기존 마커 id — 즉시 삭제하지 않고 저장 시점에 일괄 삭제
  let pendingDeleteIds: number[] = []
  let targetVersion = 0

  const currentImageId = computed(() => options.getCurrentMapImage()?.id)

  // 현재 도면이 아닌 다른 도면에 이미 등록된 linkId 목록
  const registeredElsewhereLinkIds = computed(() => {
    const current = currentImageId.value
    const linkIds = new Set<number>()
    for (const area of targetAreas.value) {
      if (area.imageId !== current) {
        linkIds.add(area.linkId)
      }
    }
    return [...linkIds]
  })

  // 타깃 전체 도면의 area를 한 번에 조회
  async function loadTargetAreas(): Promise<void> {
    const version = ++targetVersion
    const targetId = options.getTargetId()

    if (!targetId) {
      targetAreas.value = []
      areasLoading.value = false
      return
    }

    areasLoading.value = true
    const result = await callApi(
      () =>
        getMapAreaList({
          targetType: options.getTargetType(),
          targetId,
          linkType: options.getLinkType(),
          page: 0,
          size: 1000,
          sort: ['sortOrder,asc', 'id,asc'],
        }),
      { errorToast: { text: '이미지 마커를 불러오지 못했습니다.' } },
    )

    if (version !== targetVersion) {
      return
    }

    areasLoading.value = false
    targetAreas.value = result?.data ?? []
  }

  function syncMarkers(): void {
    const current = currentImageId.value
    activeMarkerLinkId.value = undefined
    pendingDeleteIds = []
    markers.value = current
      ? targetAreas.value.filter((area) => area.imageId === current).map(mapAreaToMarker)
      : []
  }

  watch(
    () => options.getTargetId(),
    () => {
      loadTargetAreas().catch(reportError)
    },
    { immediate: true },
  )

  // targetAreas 로드/갱신 시 현재 도면 마커 재구성 (도면 전환은 SFC가 syncMarkers 호출)
  watch(targetAreas, syncMarkers)

  function addButton(linkId: number, title: string): void {
    const mapImage = options.getCurrentMapImage()

    if (!mapImage) {
      toast.warning('도면을 먼저 등록한 뒤 버튼을 배치하세요.')
      return
    }

    // 이미 배치된 버튼이면 새로 만들지 않고 해당 마커를 활성화만 한다.
    const existing = markers.value.find((marker) => marker.linkId === linkId)
    if (existing) {
      activeMarkerLinkId.value = linkId
      return
    }

    const nextSortOrder =
      markers.value.reduce((max, marker) => Math.max(max, marker.sortOrder), 0) + 1
    // 여러 개 연속 추가 시 완전히 겹치지 않도록 약간씩 어긋나게 배치
    const offset = (markers.value.length % 5) * 4
    const positionX = Math.min(40 + offset, 100 - DEFAULT_MARKER_SIZE.width)
    const positionY = Math.min(45 + offset, 100 - DEFAULT_MARKER_SIZE.height)

    markers.value = [
      ...markers.value,
      {
        key: `new-${linkId}`,
        imageId: mapImage.id,
        title,
        linkId,
        areaPositionX: positionX,
        areaPositionY: positionY,
        areaSizeWidth: DEFAULT_MARKER_SIZE.width,
        areaSizeHeight: DEFAULT_MARKER_SIZE.height,
        sortOrder: nextSortOrder,
      },
    ]
    activeMarkerLinkId.value = linkId
  }

  function removeButton(linkId: number): void {
    const marker = markers.value.find((item) => item.linkId === linkId)

    if (!marker) {
      return
    }

    // 이미 저장된 마커는 즉시 삭제하지 않고 "저장" 시 일괄 삭제하도록 대기 목록에 등록
    if (marker.id) {
      pendingDeleteIds.push(marker.id)
    }

    markers.value = markers.value.filter((item) => item.linkId !== linkId)

    if (activeMarkerLinkId.value === linkId) {
      activeMarkerLinkId.value = undefined
    }
  }

  // 버튼 목록에서 클릭 시 도면의 해당 마커를 활성화(하이라이트). 마커가 있을 때만.
  function activateButton(linkId: number): void {
    if (markers.value.some((marker) => marker.linkId === linkId)) {
      activeMarkerLinkId.value = linkId
    }
  }

  // 저장 시점: 제거 대기 마커를 일괄 삭제하고 남은 마커를 생성/수정한다.
  async function persistAreas(imageId: number): Promise<void> {
    if (pendingDeleteIds.length > 0) {
      await deleteMapAreas(pendingDeleteIds)
    }

    for (const marker of markers.value) {
      const payload: MapAreaRequest = {
        imageId,
        title: marker.title,
        areaPositionX: marker.areaPositionX,
        areaPositionY: marker.areaPositionY,
        areaSizeWidth: marker.areaSizeWidth,
        areaSizeHeight: marker.areaSizeHeight,
        sortOrder: marker.sortOrder,
        linkType: options.getLinkType(),
        linkId: marker.linkId,
      }

      if (marker.id) {
        await updateMapArea(marker.id, payload)
      } else {
        await createMapArea(payload)
      }
    }
  }

  function resetMarkers(): void {
    markers.value = []
    activeMarkerLinkId.value = undefined
    pendingDeleteIds = []
    targetAreas.value = []
  }

  function reportError(error: unknown): void {
    console.error(error)
  }

  return {
    markers,
    activeMarkerLinkId,
    registeredElsewhereLinkIds,
    areasLoading,
    loadTargetAreas,
    syncMarkers,
    addButton,
    removeButton,
    activateButton,
    persistAreas,
    resetMarkers,
  }
}

function mapAreaToMarker(area: MapAreaResponse): MapMarker {
  return {
    key: `saved-${area.id}`,
    id: area.id,
    imageId: area.imageId,
    title: area.title ?? `마커 ${area.id}`,
    linkId: area.linkId,
    areaPositionX: area.areaPositionX,
    areaPositionY: area.areaPositionY,
    areaSizeWidth: area.areaSizeWidth,
    areaSizeHeight: area.areaSizeHeight,
    sortOrder: area.sortOrder,
  }
}
