<template>
  <AppModal
    :model-value="modelValue"
    title="코드리스트 설정"
    width="572px"
    cancel-label="취소"
    confirm-label="저장"
    @confirm="close"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="code-list-settings-modal">
      <ContentSection title="코드리스트 목록" class="code-list-settings-modal__content">
        <template #header-right>
          <AppButton
            class="code-list-settings-modal__action-button"
            variant="ghost"
            size="sm"
            :disabled="!checkedRowIds.length || downloading"
            @click="handleDownload"
          >
            <span class="code-list-settings-modal__button-content">
              다운로드
              <Icon name="download" :size="16" color="currentColor" />
            </span>
          </AppButton>
          <AppButton
            class="code-list-settings-modal__action-button"
            variant="ghost"
            size="sm"
            :disabled="!checkedRowIds.length || !equipmentDiagId"
            @click="handleDelete"
          >
            <span class="code-list-settings-modal__button-content">
              삭제
              <Icon name="delete" :size="16" color="currentColor" />
            </span>
          </AppButton>
          <AppButton
            class="code-list-settings-modal__action-button"
            variant="ghost"
            size="sm"
            :disabled="!equipmentDiagId || uploading"
            @click="openFilePicker"
          >
            <span class="code-list-settings-modal__button-content">
              가져오기
              <Icon name="upload" :size="16" color="currentColor" />
            </span>
          </AppButton>
        </template>

        <input
          ref="fileInputRef"
          class="code-list-settings-modal__file-input"
          type="file"
          @change="handleFileChange"
        />

        <AppTable
          v-model:checked-row-ids="checkedRowIds"
          :columns="columns"
          :data="rows"
          :total="rows.length"
          :loading="loading"
          selectable
          hide-footer
          fit-width
          :empty-text="
            equipmentDiagId ? '등록된 코드리스트가 없습니다.' : '진단타입을 선택해 주세요.'
          "
          :get-row-id="(row) => row.id"
          :get-row-selection-label="(row) => `${row.originalName || '코드리스트'} 선택`"
        />
      </ContentSection>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'

import {
  addEquipmentDiagFiles,
  deleteEquipmentDiagFiles,
  type EquipmentDiagFileResponse,
  getEquipmentDiagFiles,
} from '@/apis/equipments/equipmentDiagFileApi'
import { uploadFile } from '@/apis/files/fileApi'
import { AppButton, AppModal, Icon } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import type { DataTableRowId } from '@/components/data-table/utils'
import { useFileDownload } from '@/composables/useFileDownload'
import { callApi } from '@/utils/api/callApi'
import { feedback } from '@/utils/feedback'

interface CodeListRow {
  id: number
  fileId: number
  originalName: string
  fileSize: string
  extension: string
}

const props = defineProps<{
  modelValue: boolean
  equipmentDiagId?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const fileInputRef = useTemplateRef<HTMLInputElement>('fileInputRef')
const checkedRowIds = ref<DataTableRowId[]>([])
const rows = ref<CodeListRow[]>([])
const loading = ref(false)
const uploading = ref(false)

const { downloading, downloadMany } = useFileDownload()

const columns: AppTableColumn<CodeListRow>[] = [
  { accessorKey: 'originalName', header: '파일명' },
  { accessorKey: 'extension', header: '확장자', width: 80 },
  { accessorKey: 'fileSize', header: '파일용량', width: 80 },
]

// 모달이 열릴 때(혹은 선택 진단이 바뀔 때) 목록을 다시 받는다.
watch(
  [() => props.modelValue, () => props.equipmentDiagId],
  ([isOpen, diagId]) => {
    if (!isOpen) return
    checkedRowIds.value = []

    if (!diagId) {
      rows.value = []
      return
    }

    void loadFiles(diagId)
  },
  { immediate: true },
)

async function loadFiles(diagId: number): Promise<void> {
  loading.value = true
  const result = await callApi(() => getEquipmentDiagFiles(diagId), {
    errorToast: { text: '코드리스트를 불러오지 못했습니다.' },
  })
  loading.value = false

  rows.value = (result ?? []).map(mapResponseToRow)
}

function mapResponseToRow(item: EquipmentDiagFileResponse): CodeListRow {
  return {
    id: item.id ?? 0,
    fileId: item.fileId ?? 0,
    originalName: item.originalName ?? '',
    fileSize: formatFileSize(item.sizeBytes ?? 0),
    extension: item.extension ?? '',
  }
}

function close(): void {
  emit('update:modelValue', false)
}

async function handleDelete(): Promise<void> {
  const diagId = props.equipmentDiagId
  if (!diagId || !checkedRowIds.value.length) return

  const ids = checkedRowIds.value.filter((id): id is number => typeof id === 'number')

  const confirmed = await feedback.confirmDelete(`선택한 파일 ${ids.length}건을 삭제하시겠습니까?`)
  if (!confirmed) return

  const ok = await callApi(
    async () => {
      await deleteEquipmentDiagFiles(diagId, ids)
      return true
    },
    {
      successToast: { text: '삭제되었습니다.' },
      errorToast: { text: '삭제하지 못했습니다.' },
    },
  )

  if (!ok) return

  checkedRowIds.value = []
  await loadFiles(diagId)
}

async function handleDownload(): Promise<void> {
  if (!checkedRowIds.value.length) return

  const idSet = new Set(checkedRowIds.value)
  const targets = rows.value
    .filter((row) => idSet.has(row.id) && row.fileId > 0)
    .map((row) => ({ fileId: row.fileId, fileName: row.originalName }))

  await downloadMany(targets)
}

function openFilePicker(): void {
  fileInputRef.value?.click()
}

async function handleFileChange(event: Event): Promise<void> {
  const diagId = props.equipmentDiagId
  const target = event.target

  if (!(target instanceof HTMLInputElement) || !target.files?.length || !diagId) {
    return
  }

  const file = target.files[0]
  target.value = ''

  uploading.value = true
  const uploaded = await callApi(() => uploadFile(file), {
    errorToast: { text: '파일 업로드에 실패했습니다.' },
  })

  if (!uploaded) {
    uploading.value = false
    return
  }

  const mapped = await callApi(
    async () => {
      await addEquipmentDiagFiles(diagId, { fileIds: [uploaded.id] })
      return true
    },
    {
      successToast: { text: '추가되었습니다.' },
      errorToast: { text: '파일 매핑에 실패했습니다.' },
    },
  )

  uploading.value = false

  if (!mapped) return

  await loadFiles(diagId)
}

// 1MB 이상이면 MB, 그 외엔 KB 단위(최소 1KB)로 표시
function formatFileSize(size: number): string {
  if (size >= 1024 * 1024) {
    return `${Math.round(size / 1024 / 1024)}mb`
  }

  return `${Math.max(Math.round(size / 1024), 1)}kb`
}
</script>

<style scoped lang="scss">
.code-list-settings-modal {
  display: flex;
  flex-direction: column;
  height: 300px;
  min-height: 0;

  &__content {
    flex: 1 1 auto;
    min-height: 0;
  }

  &__button-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__action-button.app-button--sm {
    padding-inline: 8px;
  }

  &__file-input {
    display: none;
  }
}
</style>
