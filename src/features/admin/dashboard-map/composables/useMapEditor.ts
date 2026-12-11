import { computed, inject, type InjectionKey, provide, ref } from 'vue'

import { deleteMapImages } from '@/apis/mapImages/mapImageApi'
import { callApi } from '@/utils/api/callApi'
import { feedback } from '@/utils/feedback'

import { useMapDrawings } from './useMapDrawings'
import { useMapMarkers } from './useMapMarkers'

interface UseMapEditorOptions {
  // 현재 대상 노드 id (선택된 라인/스테이션/설비)
  getTargetId: () => number | undefined
  // 도면 대상 타입 — 라인/스테이션은 'S', 설비는 'E'
  getTargetType: () => 'S' | 'E'
  // 도면 마커(버튼) 링크 타입 — 라인/스테이션 하위는 'MAP_NODE', 설비 하위(센서)는 'SENSOR'
  getLinkType: () => 'MAP_NODE' | 'SENSOR'
}

/**
 * 도면 편집 화면의 단일 상태 출처.
 * 도면 목록(useMapDrawings)과 마커 편집(useMapMarkers)을 결합하고,
 * 저장 흐름까지 묶어 provide/inject로 형제 컴포넌트가 공유한다.
 */
function createMapEditor(options: UseMapEditorOptions) {
  const saving = ref(false)
  const deleting = ref(false)

  const markers = useMapMarkers({
    getCurrentMapImage: () => drawings.currentMapImage.value,
    getTargetId: options.getTargetId,
    getTargetType: options.getTargetType,
    getLinkType: options.getLinkType,
  })

  const drawings = useMapDrawings({
    getTargetId: options.getTargetId,
    getTargetType: options.getTargetType,
    onActiveImageChange: () => markers.syncMarkers(),
    onReset: () => markers.resetMarkers(),
    onImagesReloaded: () => markers.loadTargetAreas(),
  })

  const canSave = computed(
    () => Boolean(options.getTargetId() && drawings.currentMapImage.value) && !saving.value,
  )
  const canDelete = computed(() => Boolean(drawings.currentMapImage.value) && !deleting.value)

  // 저장: 도면 메타(제목/순서)와 마커 좌표를 서버에 반영한 뒤 로컬 상태를 갱신한다.
  async function saveMapImageAndAreas(): Promise<void> {
    const mapImage = drawings.currentMapImage.value

    if (!mapImage) {
      return
    }

    const result = await callApi(
      async () => {
        await drawings.persistDrawingMeta(mapImage)
        await markers.persistAreas(mapImage.id)

        return true
      },
      {
        loading: saving,
        successToast: { text: '도면 정보와 좌표가 저장되었습니다.' },
        errorToast: { text: '도면 정보를 저장하지 못했습니다.' },
      },
    )

    if (result) {
      drawings.applyDrawingMetaLocally(mapImage)
      await markers.loadTargetAreas()
    }
  }

  // 삭제: 확인 후 현재 도면(과 연관 마커)을 서버에서 제거하고 목록을 다시 받는다.
  async function deleteCurrentMapImage(): Promise<void> {
    const mapImage = drawings.currentMapImage.value

    if (!mapImage) {
      return
    }

    const confirmed = await feedback.confirmDelete('현재 도면을 삭제하시겠습니까?', '도면 삭제')

    if (!confirmed) {
      return
    }

    const result = await callApi(
      async () => {
        await deleteMapImages([mapImage.id])

        return true
      },
      {
        loading: deleting,
        successToast: { text: '도면이 삭제되었습니다.' },
        errorToast: { text: '도면을 삭제하지 못했습니다.' },
      },
    )

    if (result) {
      await drawings.reloadImages()
      await markers.loadTargetAreas()
    }
  }

  return {
    ...markers,
    ...drawings,
    saving,
    deleting,
    canSave,
    canDelete,
    saveMapImageAndAreas,
    deleteCurrentMapImage,
  }
}

export type MapEditorContext = ReturnType<typeof createMapEditor>

const MAP_EDITOR_KEY: InjectionKey<MapEditorContext> = Symbol('map-editor')

export function provideMapEditor(options: UseMapEditorOptions): MapEditorContext {
  const context = createMapEditor(options)
  provide(MAP_EDITOR_KEY, context)

  return context
}

export function useMapEditor(): MapEditorContext {
  const context = inject(MAP_EDITOR_KEY)

  if (!context) {
    throw new Error('useMapEditor는 provideMapEditor 하위에서만 사용할 수 있습니다.')
  }

  return context
}
