<template>
  <PdfViewerModal
    :model-value="modelValue && manuals.length > 0"
    :items="manuals"
    :subtitle="equipment?.name"
    :loading="isManualListLoading"
    :preview="previewManual"
    @update:model-value="handleViewerModelValue"
    @closed="handleClosed"
  >
    <template #actions>
      <AppButton size="sm" variant="line" tone="primary" @click="openFilePicker">업로드</AppButton>
    </template>
  </PdfViewerModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import {
  type EquipmentManualResponse,
  fetchEquipmentManualPreview,
  getEquipmentManualList,
  uploadEquipmentManual,
} from '@/apis/equipments/equipmentManualApi'
import { AppButton } from '@/components/app'
import { type PdfViewerItem, PdfViewerModal } from '@/components/common/pdf'
import { useFileUploadPicker } from '@/composables/useFileUploadPicker'
import { callApi } from '@/utils/api/callApi'

const props = defineProps<{
  modelValue: boolean
  equipment: { id: number; name: string } | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  closed: []
}>()

const manuals = ref<EquipmentManualResponse[]>([])
const isManualListLoading = ref(false)

const { openFilePicker } = useFileUploadPicker({
  upload: uploadManualFile,
  accept: 'application/pdf,.pdf',
  validate: isPdfFile,
  invalidFileMessage: 'PDF 파일만 업로드할 수 있습니다.',
  successMessage: '메뉴얼을 업로드했습니다.',
  errorMessage: '메뉴얼 업로드에 실패했습니다.',
  onSuccess: (nextManuals) => {
    manuals.value = nextManuals
    if (nextManuals.length > 0) {
      emit('update:modelValue', true)
    }
  },
})

watch(
  () => props.modelValue,
  (modelValue) => {
    if (!modelValue) return
    // openManual 내부 API는 callApi가 에러를 자체 처리하므로 await 없이 fire-and-forget으로 호출한다.
    openManual()
  },
)

async function openManual(): Promise<void> {
  manuals.value = []

  const nextManuals = await fetchManualList()
  if (nextManuals === undefined) {
    emit('update:modelValue', false)
    emit('closed')
    return
  }

  if (nextManuals.length === 0) {
    emit('update:modelValue', false)
    openFilePicker()
  }
}

async function fetchManualList(): Promise<EquipmentManualResponse[] | undefined> {
  const equipment = props.equipment
  if (!equipment) return undefined

  const nextManuals = await callApi(() => getEquipmentManualList(equipment.id), {
    loading: isManualListLoading,
    errorToast: { text: '메뉴얼 목록을 불러오지 못했습니다.' },
  })

  if (!nextManuals) return undefined

  manuals.value = nextManuals
  return nextManuals
}

async function previewManual(item: PdfViewerItem): Promise<Blob | undefined> {
  const equipment = props.equipment
  if (!equipment) return undefined

  return fetchEquipmentManualPreview(equipment.id, item.id)
}

async function uploadManualFile(
  file: File,
  onProgress: (progress: number) => void,
): Promise<EquipmentManualResponse[] | undefined> {
  const equipment = props.equipment
  if (!equipment) return undefined

  return callApi(
    async () => {
      await uploadEquipmentManual(equipment.id, file, manuals.value.length, onProgress)
      return getEquipmentManualList(equipment.id)
    },
    {
      successToast: false,
      errorToast: false,
    },
  )
}

function handleViewerModelValue(value: boolean): void {
  emit('update:modelValue', value)
}

function handleClosed(): void {
  manuals.value = []
  emit('closed')
}

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}
</script>
