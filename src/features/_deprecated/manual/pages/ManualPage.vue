<template>
  <div class="manual-page">
    <aside class="manual-page__list-panel" aria-label="메뉴얼 목록">
      <div class="manual-page__list-header">
        <Typography as="h1" variant="label-lg-sb" color="var(--color-neutral-gray-900)">
          메뉴얼 목록
        </Typography>
        <AppButton
          variant="line"
          size="xs"
          color="var(--color-primary-500)"
          @click="openUploadModal"
        >
          업로드
        </AppButton>
      </div>

      <div v-if="isListLoading" aria-busy="true" aria-label="메뉴얼 목록을 불러오는 중">
        <AppSkeleton :rows="8" />
      </div>

      <div
        v-else-if="manuals.length > 0"
        class="manual-page__manual-list"
        role="listbox"
        aria-label="메뉴얼 파일 목록"
      >
        <div v-for="manual in manuals" :key="manual.id" class="manual-page__manual-row">
          <button
            type="button"
            class="manual-page__manual-item"
            :class="{
              'manual-page__manual-item--active': manual.id === selectedManualId,
            }"
            role="option"
            :aria-selected="manual.id === selectedManualId"
            @click="selectManual(manual)"
          >
            <Typography
              as="span"
              :variant="manual.id === selectedManualId ? 'label-md-sb' : 'label-md-m'"
              :color="
                manual.id === selectedManualId
                  ? 'var(--color-primary-500)'
                  : 'var(--color-neutral-gray-700)'
              "
              line-height="12px"
              ellipsis
            >
              {{ manual.originalName }}
            </Typography>
          </button>

          <AppButton
            variant="text"
            size="xs"
            icon
            native-type="button"
            :width="16"
            class="manual-page__delete-button"
            :disabled="deletingManualId === manual.id"
            :aria-label="`${manual.originalName} 삭제`"
            @click="deleteManual(manual)"
          >
            <Icon name="delete" :size="16" color="currentColor" />
          </AppButton>
        </div>
      </div>

      <div v-else class="manual-page__empty">
        <Typography as="p" variant="label-md-m" color="var(--color-neutral-gray-500)">
          등록된 메뉴얼이 없습니다
        </Typography>
      </div>
    </aside>

    <section class="manual-page__viewer-panel" aria-label="PDF 뷰어">
      <ManualPdfViewer
        class="manual-page__pdf-viewer"
        :source-url="selectedPdfUrl"
        :file-name="selectedManual?.originalName"
      />
    </section>

    <UploadModal
      v-model="isUploadModalOpen"
      accept="application/pdf,.pdf"
      invalid-file-message="PDF 파일만 업로드할 수 있습니다."
      success-message="메뉴얼을 업로드했습니다."
      error-message="메뉴얼 업로드에 실패했습니다."
      :upload="uploadManualFile"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import type { ManualResponse } from '@/apis/manuals/manualApi'
import {
  deleteManuals,
  fetchManualPreview,
  getManualList,
  uploadManual,
} from '@/apis/manuals/manualApi'
import { AppButton, AppSkeleton, Icon, Typography } from '@/components/app'
import { UploadModal } from '@/components/common/feedback'
import { useFileObjectUrlCache } from '@/composables/useFileObjectUrlCache'
import { callApi } from '@/utils/api/callApi'
import { feedback } from '@/utils/feedback'

import ManualPdfViewer from '../components/ManualPdfViewer.vue'

const manuals = ref<ManualResponse[]>([])
const selectedManualId = ref<number | undefined>()
const selectedPdfUrl = ref<string>()
const isListLoading = ref(false)
const isUploadModalOpen = ref(false)
const deletingManualId = ref<number>()

// manual.id 기준 PDF Blob/ObjectURL 캐시. 동일 메뉴얼 재선택 시 즉시 표시.
const { getObjectUrl, revokeExcept } = useFileObjectUrlCache()

// manuals 목록 갱신 시 사라진 manual.id의 캐시는 즉시 정리
watch(manuals, (next) => {
  revokeExcept(next.map((manual) => manual.id))
})

const selectedManual = computed(() =>
  manuals.value.find((manual) => manual.id === selectedManualId.value),
)

function applyManualList(nextManuals: ManualResponse[]): void {
  manuals.value = nextManuals

  if (
    selectedManualId.value !== undefined &&
    !nextManuals.some((manual) => manual.id === selectedManualId.value)
  ) {
    selectedManualId.value = undefined
  }
}

async function fetchManualList(): Promise<void> {
  const nextManuals = await callApi(() => getManualList(), {
    loading: isListLoading,
    errorToast: { text: '메뉴얼 목록을 불러오지 못했습니다.' },
  })

  if (!nextManuals) {
    return
  }

  applyManualList(nextManuals)
  await loadSelectedPdf()
}

function openUploadModal(): void {
  isUploadModalOpen.value = true
}

async function uploadManualFile(file: File, onProgress: (progress: number) => void): Promise<void> {
  const nextManuals = await callApi(
    async () => {
      await uploadManual(file, manuals.value.length, onProgress)
      return getManualList()
    },
    {
      successToast: false,
      errorToast: false,
    },
  )

  if (!nextManuals) {
    throw new Error('Manual upload failed')
  }

  applyManualList(nextManuals)
  const lastManual = nextManuals[nextManuals.length - 1]

  if (lastManual) {
    selectedManualId.value = lastManual.id
    await loadSelectedPdf()
  }
}

async function selectManual(manual: ManualResponse): Promise<void> {
  selectedManualId.value = manual.id
  await loadSelectedPdf()
}

async function deleteManual(manual: ManualResponse): Promise<void> {
  const confirmed = await feedback.confirm({
    title: '메뉴얼 삭제',
    message: `${manual.originalName}을 삭제하시겠습니까?`,
    confirmText: '삭제',
  })
  if (!confirmed) return

  deletingManualId.value = manual.id

  try {
    const deleted = await callApi(
      async () => {
        await deleteManuals([manual.id])
        return true
      },
      {
        successToast: { text: '메뉴얼을 삭제했습니다.' },
        errorToast: { text: '메뉴얼 삭제에 실패했습니다.' },
      },
    )

    if (!deleted) {
      return
    }

    const nextManuals = await callApi(() => getManualList(), {
      errorToast: { text: '메뉴얼 목록을 갱신하지 못했습니다.' },
    })

    if (!nextManuals) {
      return
    }

    const deletedSelectedManual = selectedManualId.value === manual.id

    applyManualList(nextManuals)

    if (deletedSelectedManual) {
      selectedManualId.value = nextManuals[0]?.id
    }

    await loadSelectedPdf()
  } finally {
    deletingManualId.value = undefined
  }
}

async function loadSelectedPdf(): Promise<void> {
  const manual = selectedManual.value

  if (!manual) {
    selectedPdfUrl.value = undefined
    return
  }

  const url = await getObjectUrl(manual.id, () =>
    callApi(() => fetchManualPreview(manual.id), {
      errorToast: { text: '메뉴얼 파일을 불러오지 못했습니다.' },
    }),
  )

  // await 중 다른 메뉴얼이 선택됐을 수 있으니 stale 체크
  if (selectedManual.value?.id !== manual.id) return

  selectedPdfUrl.value = url
}

onMounted(() => {
  fetchManualList()
})
</script>

<style scoped lang="scss">
.manual-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  align-items: stretch;
  gap: 16px;
  height: 100%;

  &__list-panel,
  &__viewer-panel {
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__list-panel {
    flex: 0 0 280px;
    width: 280px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    padding: 16px;
    overflow: hidden;
  }

  &__list-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
  }

  &__manual-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-height: 0;
  }

  &__empty {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px 8px;
    text-align: center;
  }

  &__manual-row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 4px;
    padding-right: 4px;
  }

  &__manual-item {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 28px;
    display: flex;
    align-items: center;
    padding: 8px;
    border-radius: 6px;

    &:hover {
      background-color: var(--color-neutral-gray-150);
    }

    &--active,
    &--active:hover {
      background-color: var(--color-primary-100);
    }
  }

  &__delete-button {
    flex: 0 0 16px;
    color: var(--color-neutral-gray-350);

    &:hover:not(.is-disabled) {
      color: var(--color-system-red-500);
    }
  }

  &__viewer-panel {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    padding: 16px;
    display: flex;
    flex-direction: column;
  }

  &__pdf-viewer {
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
  }
}
</style>
