import { onBeforeUnmount, ref } from 'vue'

import { toast } from '@/utils/toast'

type UploadProgressHandler = (progress: number) => void
type FileUploadHandler<TResult> = (
  file: File,
  onProgress: UploadProgressHandler,
) => Promise<TResult | undefined>
type FileUploadValidator = (file: File) => boolean
type FileUploadSuccessHandler<TResult> = (result: TResult, file: File) => void | Promise<void>
type FileUploadErrorHandler = (error: unknown, file: File) => void | Promise<void>

interface FileUploadPickerOptions<TResult> {
  upload: FileUploadHandler<TResult>
  accept?: string
  validate?: FileUploadValidator
  invalidFileTitle?: string
  invalidFileMessage?: string
  successMessage?: string | false
  errorTitle?: string
  errorMessage?: string | false
  onSuccess?: FileUploadSuccessHandler<TResult>
  onError?: FileUploadErrorHandler
}

export function useFileUploadPicker<TResult>(options: FileUploadPickerOptions<TResult>) {
  const fileInputRef = ref<HTMLInputElement | null>(null)
  const isUploading = ref(false)
  const uploadProgress = ref(0)

  onBeforeUnmount(() => {
    fileInputRef.value?.removeEventListener('change', handleFileChange)
    fileInputRef.value?.remove()
    fileInputRef.value = null
  })

  function openFilePicker(): void {
    if (isUploading.value) return
    ensureFileInput()
    fileInputRef.value?.click()
  }

  function ensureFileInput(): void {
    if (fileInputRef.value) return

    const input = document.createElement('input')
    input.type = 'file'
    input.accept = options.accept ?? ''
    input.style.display = 'none'
    input.addEventListener('change', handleFileChange)
    document.body.append(input)
    fileInputRef.value = input
  }

  async function handleFileChange(event: Event): Promise<void> {
    const input = event.currentTarget
    if (!(input instanceof HTMLInputElement)) return

    const file = input.files?.[0]
    input.value = ''

    if (!file) return

    await uploadSelectedFile(file)
  }

  async function uploadSelectedFile(file: File): Promise<TResult | undefined> {
    if (options.validate && !options.validate(file)) {
      toast.warning(options.invalidFileMessage ?? '업로드할 수 없는 파일 형식입니다.', {
        title: options.invalidFileTitle ?? '파일 형식 확인',
      })
      return undefined
    }

    isUploading.value = true
    uploadProgress.value = 0

    try {
      const result = await options.upload(file, (progress) => {
        uploadProgress.value = progress
      })

      if (result === undefined) {
        showErrorToast()
        return undefined
      }

      await options.onSuccess?.(result, file)

      if (options.successMessage !== false) {
        toast.success(options.successMessage ?? '파일을 업로드했습니다.')
      }

      return result
    } catch (error) {
      await options.onError?.(error, file)
      showErrorToast()
      return undefined
    } finally {
      isUploading.value = false
    }
  }

  function showErrorToast(): void {
    if (options.errorMessage === false) return

    toast.error(options.errorMessage ?? '파일 업로드에 실패했습니다.', {
      title: options.errorTitle ?? '오류',
    })
  }

  return {
    fileInputRef,
    handleFileChange,
    isUploading,
    openFilePicker,
    uploadProgress,
    uploadSelectedFile,
  }
}
