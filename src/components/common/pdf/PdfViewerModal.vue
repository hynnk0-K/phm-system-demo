<template>
  <AppModal
    :model-value="modelValue"
    class="pdf-viewer-modal"
    width="988px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
    @open="handleOpen"
    @closed="handleClosed"
  >
    <template #header>
      <div class="pdf-viewer-modal__title">
        <Typography variant="label-lg-b" color="var(--color-neutral-black)" line-height="1">
          {{ title }}
        </Typography>
        <span v-if="subtitle" class="pdf-viewer-modal__dot" aria-hidden="true" />
        <Typography
          v-if="subtitle"
          variant="label-lg-b"
          color="var(--color-neutral-black)"
          line-height="1"
          ellipsis
        >
          {{ subtitle }}
        </Typography>
      </div>
    </template>

    <div class="pdf-viewer-modal__content">
      <aside class="pdf-viewer-modal__list" aria-label="PDF 페이지 목록">
        <template v-if="loading || pdfLoading">
          <div v-for="n in 3" :key="`page-skeleton-${n}`" class="pdf-viewer-modal__page-skeleton">
            <AppSkeleton variant="image" />
          </div>
        </template>
        <button
          v-for="pageNumber in pageNumbers"
          v-else
          :key="pageNumber"
          type="button"
          class="pdf-viewer-modal__page"
          :class="{ 'pdf-viewer-modal__page--active': pageNumber === selectedPageNumber }"
          @click="selectPage(pageNumber)"
        >
          <img
            v-if="pageThumbnails[pageNumber - 1]"
            class="pdf-viewer-modal__page-thumbnail"
            :src="pageThumbnails[pageNumber - 1]"
            :alt="`${pageNumber}p 미리보기`"
          />
          <span class="pdf-viewer-modal__page-label">{{ pageNumber }}p</span>
        </button>
      </aside>

      <PdfViewer
        class="pdf-viewer-modal__viewer"
        :source-url="selectedPdfUrl"
        :file-name="selectedItem?.originalName"
        :page-number="selectedPageNumber"
        :loading="pdfLoading"
        empty-text="메뉴얼을 불러오지 못했습니다."
        @page-count="handlePageCount"
        @page-thumbnails="handlePageThumbnails"
        @page-change="handlePageChange"
      />
    </div>

    <div v-if="$slots.actions" class="pdf-viewer-modal__actions">
      <slot name="actions" />
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { AppModal, AppSkeleton, Typography } from '@/components/app'
import { useFileObjectUrlCache } from '@/composables/useFileObjectUrlCache'
import { callApi } from '@/utils/api/callApi'

import PdfViewer from './PdfViewer.vue'

export interface PdfViewerItem {
  id: number
  originalName?: string
}

type PreviewLoader = (item: PdfViewerItem) => Promise<Blob | undefined>

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title?: string
    subtitle?: string
    items: PdfViewerItem[]
    loading?: boolean
    preview: PreviewLoader
  }>(),
  {
    title: '메뉴얼',
    subtitle: '',
    loading: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  open: []
  closed: []
}>()

const selectedItemId = ref<number>()
const selectedPdfUrl = ref<string>()
const selectedPageNumber = ref(1)
const pageCount = ref(0)
const pageThumbnails = ref<string[]>([])
// PDF 파일(blob)을 받아오는 동안의 로딩 상태
const pdfLoading = ref(false)

const { getObjectUrl, revokeExcept } = useFileObjectUrlCache()

const selectedItem = computed(() => props.items.find((item) => item.id === selectedItemId.value))
const pageNumbers = computed(() => Array.from({ length: pageCount.value }, (_, index) => index + 1))

watch(
  () => props.items,
  (items) => {
    revokeExcept(items.map((item) => item.id))

    if (
      selectedItemId.value !== undefined &&
      !items.some((item) => item.id === selectedItemId.value)
    ) {
      selectedItemId.value = items[0]?.id
    }

    if (selectedItemId.value === undefined) {
      selectedItemId.value = items[0]?.id
    }
  },
)

watch(selectedItem, () => {
  loadSelectedPdf()
})

function handleOpen(): void {
  emit('open')
  selectedItemId.value = props.items[0]?.id
}

function handleClosed(): void {
  selectedItemId.value = undefined
  selectedPdfUrl.value = undefined
  selectedPageNumber.value = 1
  pageCount.value = 0
  pageThumbnails.value = []
  pdfLoading.value = false

  emit('closed')
}

function selectPage(pageNumber: number): void {
  selectedPageNumber.value = pageNumber
}

function handlePageCount(count: number): void {
  pageCount.value = count

  if (selectedPageNumber.value > count) {
    selectedPageNumber.value = count
  }
}

function handlePageThumbnails(thumbnails: string[]): void {
  pageThumbnails.value = thumbnails
}

function handlePageChange(pageNumber: number): void {
  selectedPageNumber.value = pageNumber
}

async function loadSelectedPdf(): Promise<void> {
  const item = selectedItem.value

  if (!item) {
    selectedPdfUrl.value = undefined
    pageCount.value = 0
    pageThumbnails.value = []
    pdfLoading.value = false
    return
  }

  pageCount.value = 0
  pageThumbnails.value = []
  selectedPageNumber.value = 1
  pdfLoading.value = true

  const url = await getObjectUrl(item.id, () =>
    callApi(() => props.preview(item), {
      errorToast: { text: '메뉴얼 파일을 불러오지 못했습니다.' },
    }),
  )

  // 로딩 중 다른 메뉴얼로 전환되었으면 최신 요청이 상태를 관리하도록 둔다.
  if (selectedItem.value?.id !== item.id) return

  selectedPdfUrl.value = url
  pdfLoading.value = false
}
</script>

<style scoped lang="scss">
:global(.pdf-viewer-modal.app-modal .app-modal__body) {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  padding-bottom: 16px;
}

.pdf-viewer-modal {
  &__title {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 8px;
  }

  &__dot {
    flex: 0 0 auto;
    width: 2px;
    height: 2px;
    border-radius: 999px;
    background-color: var(--color-neutral-black);
  }

  &__content {
    display: flex;
    align-items: stretch;
    flex: 1 1 auto;
    gap: 16px;
    width: 100%;
    height: min(864px, calc(100vh - 176px));
    min-height: 520px;
    max-height: 100%;
    min-width: 0;
  }

  &__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: flex-start;
    padding-top: 16px;
  }

  &__list {
    flex: 0 0 160px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    overflow: auto;
  }

  &__page-skeleton {
    flex: 0 0 auto;
    width: 100%;
    height: 120px;
    overflow: hidden;
  }

  &__page {
    position: relative;
    width: 100%;
    height: 120px;
    padding: 0;
    overflow: hidden;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    cursor: pointer;

    &--active {
      border: 3px solid var(--color-primary-400);
    }
  }

  &__page-thumbnail {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__page-label {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 28px;
    color: var(--color-neutral-white);
    font-size: 13px;
    font-weight: 600;
    line-height: 1;
    background-color: rgb(0 0 0 / 50%);
  }

  &__viewer {
    flex: 1 1 auto;
  }
}
</style>
