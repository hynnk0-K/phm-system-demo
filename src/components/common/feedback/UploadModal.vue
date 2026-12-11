<template>
  <el-dialog
    class="upload-modal-dialog"
    :model-value="modelValue"
    width="502px"
    :show-close="false"
    :close-on-click-modal="!isUploading"
    align-center
    @closed="handleClosed"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="upload-modal">
      <button
        type="button"
        class="upload-modal__drop-zone"
        :disabled="isUploading"
        @click="openFilePicker"
        @dragover.prevent
        @drop.prevent="handleDrop"
      >
        <Icon name="save" :size="32" color="var(--color-primary-500)" />
        <Typography variant="title-lg" color="var(--color-primary-500)">
          파일을 업로드하세요
        </Typography>
      </button>

      <div v-if="selectedFile" class="upload-modal__file">
        <Icon name="save" :size="32" color="var(--color-neutral-gray-600)" />
        <div class="upload-modal__file-content">
          <Typography variant="body-md-b" color="var(--color-neutral-black)" ellipsis>
            {{ selectedFile.name }}
          </Typography>
          <div
            class="upload-modal__progress"
            :class="{ 'upload-modal__progress--error': hasUploadError }"
            aria-hidden="true"
          >
            <div
              class="upload-modal__progress-bar"
              :class="{
                'upload-modal__progress-bar--animated': isProgressTransitionEnabled,
              }"
              :style="{ width: `${resolvedProgress}%` }"
            />
          </div>
          <div class="upload-modal__meta">
            <Typography
              variant="label-md-r"
              :color="
                hasUploadError ? 'var(--color-system-red-500)' : 'var(--color-neutral-gray-750)'
              "
            >
              {{ uploadedSizeText }} of {{ fileSizeText }}
            </Typography>
            <Typography
              variant="label-md-r"
              :color="hasUploadError ? 'var(--color-system-red-500)' : 'var(--color-primary-500)'"
            >
              {{ statusText }}
            </Typography>
          </div>
          <Typography
            v-if="hasUploadError"
            variant="label-md-r"
            color="var(--color-system-red-500)"
          >
            {{ uploadErrorMessage }}
          </Typography>
        </div>
      </div>

      <input
        ref="fileInputRef"
        class="upload-modal__file-input"
        type="file"
        :accept="accept"
        @change="handleFileChange"
      />

      <AppButton
        size="xl"
        full-width
        :loading="isUploading"
        :disabled="!selectedFile"
        @click="confirmUpload"
      >
        확인
      </AppButton>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { AppButton, Icon, Typography } from '@/components/app'
import { toast } from '@/utils/toast'

type UploadProgressHandler = (progress: number) => void
type UploadHandler = (file: File, onProgress: UploadProgressHandler) => Promise<void>

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    upload: UploadHandler
    accept?: string
    invalidFileMessage?: string
    invalidFileTitle?: string
    successMessage?: string
    errorMessage?: string
    errorTitle?: string
  }>(),
  {
    accept: '',
    invalidFileMessage: '업로드할 수 없는 파일 형식입니다.',
    invalidFileTitle: '파일 형식 확인',
    successMessage: '파일을 업로드했습니다.',
    errorMessage: '파일 업로드에 실패했습니다.',
    errorTitle: '오류',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  closed: []
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File>()
const isUploading = ref(false)
const uploadProgress = ref(0)
const hasUploadError = ref(false)
const uploadErrorMessage = ref('')
const isProgressTransitionEnabled = ref(false)

const resolvedProgress = computed(() => Math.min(Math.max(uploadProgress.value, 0), 100))
const fileSizeText = computed(() => formatFileSize(selectedFile.value?.size ?? 0))
const uploadedSizeText = computed(() =>
  formatFileSize(((selectedFile.value?.size ?? 0) * resolvedProgress.value) / 100),
)
const statusText = computed(() => {
  if (hasUploadError.value) {
    return 'Upload failed'
  }

  if (isUploading.value) {
    return `Uploading.....${Math.round(resolvedProgress.value)}%`
  }

  return `${Math.round(resolvedProgress.value)}%`
})

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen && !isUploading.value) {
      resetUploadState()
    }
  },
)

function openFilePicker(): void {
  fileInputRef.value?.click()
}

function handleFileChange(event: Event): void {
  const input = event.target

  if (!(input instanceof HTMLInputElement)) {
    return
  }

  const file = input.files?.[0]
  input.value = ''

  applySelectedFile(file)
}

function handleDrop(event: DragEvent): void {
  if (isUploading.value) {
    return
  }

  applySelectedFile(event.dataTransfer?.files[0])
}

function applySelectedFile(file: File | undefined): void {
  if (!file) {
    return
  }

  if (!isAcceptedFile(file)) {
    toast.warning(props.invalidFileMessage, { title: props.invalidFileTitle })
    return
  }

  selectedFile.value = file
  uploadProgress.value = 0
  isProgressTransitionEnabled.value = false
  clearUploadError()
}

async function confirmUpload(): Promise<void> {
  if (!selectedFile.value) {
    return
  }

  isUploading.value = true
  uploadProgress.value = 0
  isProgressTransitionEnabled.value = false
  clearUploadError()

  try {
    await props.upload(selectedFile.value, updateUploadProgress)
    uploadProgress.value = 100
  } catch (error) {
    console.error(error)
    isProgressTransitionEnabled.value = false
    uploadProgress.value = 0
    hasUploadError.value = true
    uploadErrorMessage.value = props.errorMessage
    toast.error(props.errorMessage, { title: props.errorTitle })
    return
  } finally {
    isUploading.value = false
  }

  toast.success(props.successMessage)
  emit('update:modelValue', false)
}

function handleClosed(): void {
  resetUploadState()
  emit('closed')
}

function resetUploadState(): void {
  selectedFile.value = undefined
  uploadProgress.value = 0
  isProgressTransitionEnabled.value = false
  clearUploadError()
}

function updateUploadProgress(progress: number): void {
  isProgressTransitionEnabled.value = progress > uploadProgress.value
  uploadProgress.value = progress
}

function clearUploadError(): void {
  hasUploadError.value = false
  uploadErrorMessage.value = ''
}

function isAcceptedFile(file: File): boolean {
  const acceptRules = props.accept
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)

  if (acceptRules.length === 0) {
    return true
  }

  const fileType = file.type.toLowerCase()
  const fileName = file.name.toLowerCase()

  return acceptRules.some((rule) => {
    if (rule.startsWith('.')) {
      return fileName.endsWith(rule)
    }

    if (rule.endsWith('/*')) {
      return fileType.startsWith(rule.slice(0, -1))
    }

    return fileType === rule
  })
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${Math.round(bytes)}B`
  }

  if (bytes < 1024 * 1024) {
    return `${formatDecimal(bytes / 1024)}KB`
  }

  return `${formatDecimal(bytes / 1024 / 1024)}MB`
}

function formatDecimal(value: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
  }).format(value)
}
</script>

<style scoped lang="scss">
:global(.upload-modal-dialog) {
  padding: 16px;
  border-radius: 16px;
  box-shadow: 0 0 10px rgb(0 0 0 / 20%);
}

:global(.upload-modal-dialog .el-dialog__header) {
  display: none;
}

:global(.upload-modal-dialog .el-dialog__body) {
  padding: 0;
}

.upload-modal {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 16px;
  overflow: hidden;

  &__drop-zone {
    display: flex;
    flex: 1 0 0;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 140px;
    width: 100%;
    padding: 28px 21px;
    background-color: var(--color-neutral-white);
    border: 1px dashed var(--color-neutral-gray-300);
    border-radius: 8px;
    cursor: pointer;

    &:disabled {
      cursor: default;
    }
  }

  &__file {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
    min-width: 0;
    padding-left: 8px;
  }

  &__file-content {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    min-width: 0;
  }

  &__progress {
    width: 100%;
    height: 2px;
    overflow: hidden;
    padding-right: 60px;
    background-color: var(--color-secondary-navy-200);

    &--error {
      padding-right: 0;

      .upload-modal__progress-bar {
        width: 100% !important;
        background-color: var(--color-system-red-500);
      }
    }
  }

  &__progress-bar {
    height: 100%;
    background-color: var(--color-primary-500);

    &--animated {
      transition: width 0.18s ease;
    }
  }

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-width: 0;
  }

  &__file-input {
    display: none;
  }
}
</style>
