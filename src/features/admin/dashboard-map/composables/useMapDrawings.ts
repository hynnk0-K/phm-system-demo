import { computed, onBeforeUnmount, ref, watch } from 'vue'

import { downloadFile, type FileResponse, uploadFile } from '@/apis/files/fileApi'
import {
  createMapImage,
  getMapImageList,
  type MapImageRequest,
  type MapImageResponse,
  updateMapImage,
} from '@/apis/mapImages/mapImageApi'
import { useFileObjectUrlCache } from '@/composables/useFileObjectUrlCache'
import { useFileUploadPicker } from '@/composables/useFileUploadPicker'
import { callApi } from '@/utils/api/callApi'
import { optionalNumber } from '@/utils/convert'

interface UseMapDrawingsOptions {
  // 현재 대상 노드 id (선택된 라인/스테이션/설비)
  getTargetId: () => number | undefined
  // 도면 대상 타입 (라인/스테이션 'S', 설비 'E')
  getTargetType: () => 'S' | 'E'
  // 활성 도면이 바뀔 때 호출 — 마커 로드 등 외부 연동용
  onActiveImageChange: (mapImage: MapImageResponse | undefined) => void | Promise<void>
  // 상태 초기화 시 호출 — 마커 상태 초기화 등 외부 연동용
  onReset: () => void
  // 업로드 등으로 도면 목록이 갱신된 뒤 호출 — 타깃 area(등록 현황) 재로드용
  onImagesReloaded: () => void | Promise<void>
}

/**
 * 도면 목록·네비게이션·미리보기(blob 캐싱)·업로드를 관리한다.
 * 마커/저장과의 연동은 options 콜백(onActiveImageChange/onReset)으로만 노출한다.
 */
export function useMapDrawings(options: UseMapDrawingsOptions) {
  const mapImages = ref<MapImageResponse[]>([])
  const activeImageIndex = ref(0)
  const uploadedFile = ref<FileResponse>()
  const selectedFileName = ref('')
  const previewUrl = ref<string>()
  const previewLoading = ref(false) // 선택된 도면의 이미지 파일(blob) 다운로드 중 — 도면은 정해졌고 그림만 받는 단계
  const loading = ref(false) // 도면 목록(getMapImageList) 조회 중 — 이 라인에 어떤 도면이 있는지 모르는 단계
  const loadError = ref(false) // 도면 목록 조회 실패 — 빈 목록(정상)과 서버 에러를 구분해 안내 문구를 다르게 표시
  const drawingName = ref('')
  const drawingOrder = ref('')

  let uploadPreviewObjectUrl: string | undefined
  let loadVersion = 0
  let uploadVersion = 0
  let previewVersion = 0
  // 직전에 처리한 도면 id — 동일 도면 재진입 시 download/map-areas 중복 요청 방지
  let appliedMapImageId: number | undefined

  const { clearObjectUrls, getObjectUrl, peekObjectUrl } = useFileObjectUrlCache()
  const {
    isUploading: uploading,
    openFilePicker,
    uploadSelectedFile,
  } = useFileUploadPicker({
    upload: startUpload,
    accept: 'image/*',
    validate: isImageFile,
    invalidFileMessage: '이미지 파일만 업로드할 수 있습니다.',
    successMessage: false,
    errorMessage: false,
    onError: reportUploadError,
  })

  const currentMapImage = computed(() => mapImages.value[activeImageIndex.value])
  // 루프 캐러셀: 도면이 2장 이상이면 양쪽 모두 이동 가능(끝에서 처음으로 순환)
  const hasMultipleImages = computed(() => mapImages.value.length > 1)
  const mapImageCount = computed(() => mapImages.value.length)
  const drawingOrderOptions = computed(() =>
    mapImages.value.map((_, index) => ({ label: String(index + 1), value: String(index + 1) })),
  )

  watch(
    () => options.getTargetId(),
    (targetId) => {
      // 타깃(라인)이 바뀔 때만 이전 도면 blob 캐시를 정리. 업로드/삭제 재조회는 캐시를 유지한다.
      clearObjectUrls()
      loadTargetImages(targetId).catch(reportLoadError)
    },
    { immediate: true },
  )

  watch(currentMapImage, (mapImage) => {
    // 같은 도면이면 재요청하지 않는다. (배열 재할당 등으로 watcher가 재발화해도 중복 요청 방지)
    if (mapImage?.id === appliedMapImageId) {
      return
    }

    appliedMapImageId = mapImage?.id
    handleMapImageChange(mapImage).catch(reportLoadError)
  })

  watch(uploadedFile, (file) => {
    if (!file) return

    drawingName.value = file.originalName ?? selectedFileName.value
    drawingOrder.value = String(mapImages.value.length + 1)
  })

  onBeforeUnmount(() => {
    revokeUploadPreviewUrl()
  })

  function handleDroppedFile(file: File): void {
    if (!options.getTargetId() || uploading.value) {
      return
    }

    uploadSelectedFile(file)
  }

  // reset=false: 업로드 직후처럼 현재 미리보기를 유지한 채 목록만 다시 받는다 (깜빡임 방지)
  async function loadTargetImages(
    targetId: number | undefined,
    { reset = true }: { reset?: boolean } = {},
  ): Promise<void> {
    const version = ++loadVersion

    if (reset) {
      resetState()
    }

    if (!targetId) {
      return
    }

    loading.value = true
    const result = await callApi(
      () =>
        getMapImageList({
          targetType: options.getTargetType(),
          targetId,
          page: 0,
          size: 100,
          sort: ['sortOrder,asc', 'id,asc'],
        }),
      {
        errorToast: { text: '도면 정보를 불러오지 못했습니다.' },
      },
    )
    loading.value = false

    if (version !== loadVersion) {
      return
    }

    loadError.value = !result
    mapImages.value = result?.data ?? []

    if (reset) {
      activeImageIndex.value = 0
    }
  }

  async function applyMapImage(mapImage: MapImageResponse | undefined): Promise<void> {
    const version = ++previewVersion
    uploadedFile.value = undefined
    selectedFileName.value = mapImage?.originalName ?? mapImage?.title ?? ''
    drawingName.value = mapImage?.title ?? mapImage?.originalName ?? ''
    drawingOrder.value = String(mapImage?.sortOrder ?? (mapImage ? activeImageIndex.value + 1 : ''))
    revokeUploadPreviewUrl()

    if (!mapImage) {
      previewUrl.value = undefined
      previewLoading.value = false
      return
    }

    // 캐시 히트면 스켈레톤 없이 즉시 표시 (도면 전환 시 깜빡임 방지)
    const cachedUrl = peekObjectUrl(mapImage.fileId)
    if (cachedUrl) {
      previewUrl.value = cachedUrl
      previewLoading.value = false
      return
    }

    previewUrl.value = undefined
    previewLoading.value = true
    const objectUrl = await getObjectUrl(mapImage.fileId, () =>
      callApi(() => downloadFile(mapImage.fileId), { errorToast: false }),
    )

    if (version !== previewVersion) {
      return
    }

    previewLoading.value = false

    if (!objectUrl) {
      return
    }

    previewUrl.value = objectUrl
  }

  async function handleMapImageChange(mapImage: MapImageResponse | undefined): Promise<void> {
    await applyMapImage(mapImage)
    await options.onActiveImageChange(mapImage)
  }

  // 업로드 파이프라인 오케스트레이터: 업로드 → 등록 → 성공 후처리 / 실패 복원.
  // 각 단계 세부는 아래 헬퍼로 분리하고, 여기서는 흐름과 stale 가드만 담당한다.
  async function startUpload(file: File): Promise<boolean | undefined> {
    const version = ++uploadVersion
    previewVersion += 1
    const targetId = options.getTargetId()

    if (!targetId) {
      return undefined
    }

    const uploaded = await uploadWithPreview(file)

    if (version !== uploadVersion) {
      return undefined
    }

    uploading.value = false

    if (!uploaded) {
      await restorePreview()
      return undefined
    }

    uploadedFile.value = uploaded

    // 업로드한 파일을 fileId 기준으로 캐시에 미리 등록 → 목록 재조회 후 같은 도면을
    // 스켈레톤/재다운로드 없이 즉시 표시 (업로드 직후 깜빡임 방지)
    await getObjectUrl(uploaded.id, () => Promise.resolve(file))

    const created = await registerMapImage(uploaded, file, targetId)

    if (created) {
      await finalizeUploadedImage(targetId)
    } else {
      await restorePreview()
    }

    return created
  }

  // 1) 파일 업로드 + 로컬 미리보기 설정. 업로드된 FileResponse(실패 시 undefined)를 반환.
  async function uploadWithPreview(file: File): Promise<FileResponse | undefined> {
    selectedFileName.value = file.name
    uploadedFile.value = undefined
    uploading.value = true
    setUploadPreviewUrl(URL.createObjectURL(file))

    return callApi(() => uploadFile(file), {
      errorToast: { text: '도면 파일을 업로드하지 못했습니다.' },
    })
  }

  // 2) 업로드된 파일로 맵 이미지 등록. 성공 시 true.
  function registerMapImage(
    uploaded: FileResponse,
    file: File,
    targetId: number,
  ): Promise<boolean | undefined> {
    return callApi(
      async () => {
        await createMapImage({
          fileId: uploaded.id,
          targetType: options.getTargetType(),
          targetId,
          title: uploaded.originalName ?? file.name,
          sortOrder: mapImages.value.length + 1,
        })

        return true
      },
      {
        successToast: { text: '도면이 추가되었습니다.' },
        errorToast: { text: '도면을 추가하지 못했습니다.' },
      },
    )
  }

  // 3-성공) 목록 재조회 후 새 도면으로 이동 + 등록 현황 재로드.
  async function finalizeUploadedImage(targetId: number): Promise<void> {
    uploadedFile.value = undefined
    // reset:false — 업로드 미리보기를 유지한 채 목록만 갱신 후 새 도면으로 이동 (깜빡임 방지)
    await loadTargetImages(targetId, { reset: false })
    activeImageIndex.value = Math.max(mapImages.value.length - 1, 0)
    // 비워진 타깃 area(등록 현황)를 다시 받아온다.
    await options.onImagesReloaded()
  }

  // 3-실패) 로컬 미리보기를 버리고 직전 활성 도면(없으면 빈 상태)으로 복원.
  async function restorePreview(): Promise<void> {
    await applyMapImage(currentMapImage.value)
  }

  function createMapImageUpdatePayload(mapImage: MapImageResponse): MapImageRequest {
    const trimmedTitle = drawingName.value.trim()

    return {
      fileId: mapImage.fileId,
      targetType: mapImage.targetType,
      targetId: mapImage.targetId,
      title: trimmedTitle.length > 0 ? trimmedTitle : undefined,
      sortOrder: optionalNumber(drawingOrder.value) ?? mapImage.sortOrder,
    }
  }

  // 저장 시점: 도면 메타(제목/순서) 서버 반영
  async function persistDrawingMeta(mapImage: MapImageResponse): Promise<void> {
    await updateMapImage(mapImage.id, createMapImageUpdatePayload(mapImage))
  }

  // 저장 성공 후: 로컬 목록(제목/순서) 갱신 + 정렬 + 활성 인덱스 유지
  function applyDrawingMetaLocally(mapImage: MapImageResponse): void {
    const payload = createMapImageUpdatePayload(mapImage)
    const nextMapImages = mapImages.value
      .map((image) =>
        image.id === mapImage.id
          ? {
              ...image,
              title: payload.title,
              sortOrder: payload.sortOrder ?? image.sortOrder,
            }
          : image,
      )
      .sort((left, right) => left.sortOrder - right.sortOrder || left.id - right.id)

    mapImages.value = nextMapImages
    activeImageIndex.value = Math.max(
      nextMapImages.findIndex((image) => image.id === mapImage.id),
      0,
    )
  }

  function prevImage(): void {
    const total = mapImages.value.length

    if (total <= 1) {
      return
    }

    activeImageIndex.value = (activeImageIndex.value - 1 + total) % total
  }

  function nextImage(): void {
    const total = mapImages.value.length

    if (total <= 1) {
      return
    }

    activeImageIndex.value = (activeImageIndex.value + 1) % total
  }

  // 도면 삭제 등으로 목록을 서버에서 다시 받아야 할 때 (활성 인덱스는 0으로 초기화)
  async function reloadImages(): Promise<void> {
    await loadTargetImages(options.getTargetId())
  }

  function resetState(): void {
    uploadVersion += 1
    previewVersion += 1
    appliedMapImageId = undefined
    mapImages.value = []
    activeImageIndex.value = 0
    uploadedFile.value = undefined
    selectedFileName.value = ''
    drawingName.value = ''
    drawingOrder.value = ''
    uploading.value = false
    loading.value = false
    loadError.value = false
    options.onReset()
    revokeUploadPreviewUrl()
    previewUrl.value = undefined
    previewLoading.value = false
  }

  function setUploadPreviewUrl(url: string): void {
    revokeUploadPreviewUrl()
    uploadPreviewObjectUrl = url
    previewUrl.value = url
  }

  function revokeUploadPreviewUrl(): void {
    if (uploadPreviewObjectUrl) {
      URL.revokeObjectURL(uploadPreviewObjectUrl)
      uploadPreviewObjectUrl = undefined
    }
  }

  function reportLoadError(error: unknown): void {
    loading.value = false
    console.error(error)
  }

  function reportUploadError(error: unknown): void {
    uploading.value = false
    console.error(error)
  }

  function isImageFile(file: File): boolean {
    return (
      file.type.startsWith('image/') || /\.(apng|avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(file.name)
    )
  }

  return {
    activeImageIndex,
    selectedFileName,
    previewUrl,
    previewLoading,
    drawingName,
    drawingOrder,
    loading,
    loadError,
    uploading,
    currentMapImage,
    hasMultipleImages,
    mapImageCount,
    drawingOrderOptions,
    openFilePicker,
    handleDroppedFile,
    prevImage,
    nextImage,
    reloadImages,
    persistDrawingMeta,
    applyDrawingMetaLocally,
  }
}
