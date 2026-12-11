<template>
  <div class="pdf-viewer">
    <div v-if="loading" class="pdf-viewer__skeleton">
      <AppSkeleton variant="image" />
    </div>

    <VuePdfApp
      v-else-if="sourceUrl"
      :key="sourceUrl"
      class="pdf-viewer__app"
      :pdf="sourceUrl"
      :file-name="fileName"
      :config="viewerConfig"
      :page-number="pageNumber"
      page-scale="page-width"
      theme="light"
      :title="false"
      @open="handlePdfLoaded"
      @pages-rendered="handlePdfLoaded"
    />

    <div v-else class="pdf-viewer__state">
      <Icon name="picture_as_pdf" :size="40" color="var(--color-neutral-gray-500)" />
      <Typography as="p" variant="body-md-r" color="var(--color-neutral-gray-600)">
        {{ emptyText }}
      </Typography>
    </div>
  </div>
</template>

<script setup lang="ts">
import 'vue3-pdf-app/dist/icons/main.css'

import { onUnmounted, watch } from 'vue'
import VuePdfApp from 'vue3-pdf-app'

import { AppSkeleton, Icon, Typography } from '@/components/app'

type ToolbarConfigValue = boolean | ToolbarConfig | undefined

interface ToolbarConfig {
  [key: string]: ToolbarConfigValue
}

interface PdfDocumentLike {
  numPages?: number
  getPage?: (pageNumber: number) => Promise<PdfPageLike>
}

interface PdfPageViewportLike {
  width: number
  height: number
}

interface PdfPageRenderTaskLike {
  promise: Promise<void>
}

interface PdfPageLike {
  getViewport: (options: { scale: number }) => PdfPageViewportLike
  render: (options: {
    canvasContext: CanvasRenderingContext2D
    viewport: PdfPageViewportLike
  }) => PdfPageRenderTaskLike
}

interface PdfEventBusLike {
  on: (eventName: string, listener: (evt: { pageNumber?: number }) => void) => void
  off: (eventName: string, listener: (evt: { pageNumber?: number }) => void) => void
}

interface PdfViewerApplicationLike {
  pagesCount?: number
  pdfDocument?: PdfDocumentLike
  eventBus?: PdfEventBusLike
  page?: number
}

const props = withDefaults(
  defineProps<{
    sourceUrl?: string
    fileName?: string
    emptyText?: string
    pageNumber?: number
    loading?: boolean
  }>(),
  {
    sourceUrl: undefined,
    fileName: undefined,
    emptyText: '메뉴얼을 선택해 주세요',
    pageNumber: undefined,
    loading: false,
  },
)

const emit = defineEmits<{
  'page-count': [count: number]
  'page-thumbnails': [thumbnails: string[]]
  'page-change': [pageNumber: number]
}>()

let thumbnailGeneration = 0

// 현재 로드된 PDF 애플리케이션 인스턴스(페이지 이동/이벤트 연동에 사용)
let viewerApp: PdfViewerApplicationLike | undefined
let boundEventBus: PdfEventBusLike | undefined

watch(
  () => props.sourceUrl,
  () => {
    thumbnailGeneration += 1
    emit('page-thumbnails', [])
  },
)

// 부모(썸네일 클릭 등)가 페이지를 바꾸면 뷰어를 해당 페이지로 스크롤한다.
// 이미 그 페이지를 보고 있으면(스크롤로 인한 동기화) 다시 스크롤하지 않아 튕김을 방지한다.
watch(
  () => props.pageNumber,
  (pageNumber) => {
    if (viewerApp && pageNumber && viewerApp.page !== pageNumber) {
      viewerApp.page = pageNumber
    }
  },
)

// 뷰어 스크롤로 현재 페이지가 바뀌면 부모(썸네일 하이라이트)에 알린다.
function handlePageChanging(evt: { pageNumber?: number }): void {
  if (evt.pageNumber) emit('page-change', evt.pageNumber)
}

onUnmounted(() => {
  boundEventBus?.off('pagechanging', handlePageChanging)
  boundEventBus = undefined
  viewerApp = undefined
})

const viewerConfig: ToolbarConfig = {
  secondaryToolbar: {
    secondaryOpenFile: false,
  },
  toolbar: {
    toolbarViewerRight: {
      openFile: false,
    },
  },
}

function handlePdfLoaded(pdfApp: PdfViewerApplicationLike): void {
  viewerApp = pdfApp
  registerPageChangeListener(pdfApp)

  const pageCount = pdfApp.pagesCount ?? pdfApp.pdfDocument?.numPages

  if (pageCount && pageCount > 0) {
    emit('page-count', pageCount)
    const requestedGeneration = thumbnailGeneration

    renderPageThumbnails(pdfApp, pageCount, requestedGeneration).catch(() => {
      emit('page-thumbnails', [])
    })
  }
}

// pagechanging 리스너를 eventBus당 한 번만 등록한다.
// (handlePdfLoaded는 open/pages-rendered로 여러 번 호출될 수 있음)
function registerPageChangeListener(pdfApp: PdfViewerApplicationLike): void {
  const eventBus = pdfApp.eventBus
  if (!eventBus || eventBus === boundEventBus) return

  boundEventBus?.off('pagechanging', handlePageChanging)
  eventBus.on('pagechanging', handlePageChanging)
  boundEventBus = eventBus
}

async function renderPageThumbnails(
  pdfApp: PdfViewerApplicationLike,
  pageCount: number,
  requestedGeneration: number,
): Promise<void> {
  const pdfDocument = pdfApp.pdfDocument

  if (!pdfDocument?.getPage) {
    emit('page-thumbnails', [])
    return
  }

  const thumbnails: string[] = []

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    if (requestedGeneration !== thumbnailGeneration) return

    const page = await pdfDocument.getPage(pageNumber)
    const defaultViewport = page.getViewport({ scale: 1 })
    const scale = 150 / defaultViewport.width
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    const canvasContext = canvas.getContext('2d')

    if (!canvasContext) {
      thumbnails.push('')
      continue
    }

    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)

    await page.render({
      canvasContext,
      viewport,
    }).promise

    thumbnails.push(canvas.toDataURL('image/png'))
  }

  if (requestedGeneration !== thumbnailGeneration) return

  emit('page-thumbnails', thumbnails)
}
</script>

<style scoped lang="scss">
.pdf-viewer {
  min-width: 0;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background-color: var(--color-neutral-white);
  border: 1px solid rgb(50 50 50 / 10%);
  border-radius: 8px;

  &__app {
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  &__state {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    justify-content: center;
    height: 100%;
    min-height: 0;
    padding: 24px;
    background-color: #f7f9fc;
  }

  &__skeleton {
    width: 100%;
    height: 100%;
    background-color: #f7f9fc;
  }

  :deep(.pdf-app) {
    --pdf-app-background-color: #f7f9fc;
    --pdf-toolbar-color: #626872;
    --pdf-toolbar-font-color: var(--color-neutral-white);
    --pdf-toolbar-sidebar-color: #626872;
    --pdf-button-hover-font-color: var(--color-neutral-white);
    --pdf-button-toggled-color: var(--color-primary-500);
    --pdf-input-color: var(--color-neutral-white);
    --pdf-input-font-color: var(--color-neutral-gray-900);
    --pdf-loading-bar-color: var(--color-primary-500);
    --pdf-loading-bar-secondary-color: var(--color-primary-300);
    width: 100%;
    height: 100%;
    min-height: 0;
    border-radius: 8px;
  }

  :deep(.pdf-app #outerContainer) {
    background-color: #f7f9fc;
    border-radius: 8px;
  }

  :deep(.pdf-app #viewerContainer) {
    background-color: var(--color-neutral-white);
    border-top: 1px solid #cdcfd1;
  }

  :deep(.pdf-app #toolbarViewerRight) {
    display: flex;
    align-items: center;
    height: 32px;
  }

  :deep(.pdf-app #toolbarViewerRight > *) {
    display: inline-flex;
    float: none;
    align-items: center;
    justify-content: center;
    margin-top: 0;
    margin-bottom: 0;
  }

  :deep(.pdf-app #toolbarViewerRight .bookmark) {
    padding-top: 2px;
  }

  :deep(.pdf-app #viewer) {
    min-height: 100%;
    padding: 10px 16px 24px 32px;
    background-color: var(--color-neutral-gray-200);
  }

  :deep(.pdf-app .pdfViewer .page) {
    margin: 0 auto 10px;
    overflow: visible;
    background-clip: border-box;
    border: 0;
    border-image: none;
    box-shadow: none;
  }

  :deep(.pdf-app .pdfViewer .canvasWrapper),
  :deep(.pdf-app .pdfViewer .page canvas) {
    box-shadow: none;
  }
}
</style>
