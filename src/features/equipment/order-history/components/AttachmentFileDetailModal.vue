<template>
  <AppModal
    :model-value="modelValue"
    title="첨부파일 상세"
    width="436px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="attachment-file-detail-modal">
      <AppTable
        v-model:page="page"
        v-model:page-size="pageSize"
        :columns="columns"
        :data="rows"
        :total="rows.length"
        :loading="loading"
        :get-row-id="(row) => row.id"
        hide-footer
        empty-text="첨부파일이 없습니다."
        class="attachment-file-detail-modal__table"
      >
        <template #cell-fileName="{ row }">
          <Typography
            variant="body-md-m"
            color="var(--color-primary-500)"
            line-height="20px"
            link
            @click="downloadAttachment(row.original)"
          >
            {{ row.original.fileName }}
          </Typography>
        </template>
      </AppTable>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { type ErpNotiFileResponse, getErpNotiFiles } from '@/apis/erpNotis/erpNotiApi'
import { downloadFile } from '@/apis/files/fileApi'
import { AppModal, Typography } from '@/components/app'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'
import { formatDateTimeWithSeconds } from '@/utils/date'
import { saveBlob } from '@/utils/file'

interface AttachmentFileRow {
  id: number
  fileId?: number
  fileName: string
  uploadedAt: string
}

const props = defineProps<{
  modelValue: boolean
  notiId?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const page = ref(1)
const pageSize = ref(20)

// 모달 열릴 때 notiId로 첨부파일 목록(업로드 일시 포함) 조회
const files = ref<ErpNotiFileResponse[]>([])
const loading = ref(false)

watch(
  () => [props.modelValue, props.notiId] as const,
  async ([open, notiId]) => {
    if (!open) {
      files.value = []
      return
    }
    if (notiId == null) return
    loading.value = true
    const result = await callApi(() => getErpNotiFiles(notiId), {
      errorToast: { text: '첨부파일 목록을 불러오지 못했습니다.' },
    })
    loading.value = false
    files.value = result ?? []
  },
  { immediate: true },
)

const columns: AppTableColumn<AttachmentFileRow>[] = [
  { accessorKey: 'fileName', header: '파일명', width: 200 },
  { accessorKey: 'uploadedAt', header: '업로드 일시', width: 200 },
]

const rows = computed<AttachmentFileRow[]>(() =>
  files.value.map((file, index) => ({
    id: file.id ?? file.fileId ?? index,
    fileId: file.fileId,
    fileName: file.originalName ?? '-',
    uploadedAt: formatDateTimeWithSeconds(file.createdAt) || '-',
  })),
)

async function downloadAttachment(row: AttachmentFileRow): Promise<void> {
  const fileId = row.fileId
  if (fileId === undefined) return

  const blob = await callApi(() => downloadFile(fileId), {
    errorToast: { text: '첨부파일을 내려받지 못했습니다.' },
  })
  if (!blob) return

  saveBlob(blob, row.fileName)
}
</script>

<style scoped lang="scss">
.attachment-file-detail-modal {
  display: flex;
  min-height: 506px;

  &__table {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 0;
  }
}
</style>
