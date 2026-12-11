<template>
  <AppModal
    :model-value="modelValue"
    title="이미지 설정"
    width="800px"
    cancel-label="취소"
    confirm-label="저장"
    :loading="saving"
    @open="() => fetch()"
    @confirm="save"
    @closed="handleClosed"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="tree-image-settings-modal">
      <ContentSection class="tree-image-settings-modal__section">
        <template #header-left>
          <div class="tree-image-settings-modal__title">
            <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)" line-height="1">
              이미지 목록
            </Typography>
            <span class="tree-image-settings-modal__title-dot" aria-hidden="true" />
            <Typography variant="label-lg-m" color="var(--color-system-info-500)" line-height="1">
              {{ station?.name || '-' }}
            </Typography>
          </div>
        </template>

        <template #header-right>
          <AppButton
            variant="line"
            tone="danger"
            size="sm"
            :disabled="checkedRowIds.length === 0"
            @click="handleDelete"
          >
            삭제
          </AppButton>
          <AppButton variant="line" tone="primary" size="sm" @click="openFile">
            이미지 업로드
          </AppButton>
          <input
            ref="fileInputRef"
            class="tree-image-settings-modal__file-input"
            type="file"
            accept="image/*"
            @change="handleFileChange"
          />
        </template>

        <AppTable
          ref="tableRef"
          v-model:checked-row-ids="checkedRowIds"
          v-model:page="page"
          v-model:page-size="pageSize"
          :columns="columns"
          :data="rows"
          :total="total"
          :loading="loading"
          :selected-row-ids="selectedRowIds"
          empty-text="이미지를 등록하세요"
          selectable
          editable
          edit-status
          :get-row-id="(row) => row.id"
          :get-row-selection-label="(row) => `${row.imageName || '이미지'} 선택`"
          @row-click="selectRow"
        >
          <template #cell-imageName="{ row }">
            {{ row.original.imageName }}
          </template>

          <template #edit-cell-sortOrder="{ row }">
            <AppInput
              :model-value="String(row.original.sortOrder)"
              class="tree-image-settings-modal__order-input"
              size="sm"
              type="number"
              full-width
              @update:model-value="(value) => updateSortOrder(row.original, value)"
            />
          </template>

          <template #cell-isUse="{ row }">
            <AppSwitch
              :model-value="row.original.isUse"
              :aria-label="`${row.original.imageName || '이미지'} 사용여부`"
              @update:model-value="(checked) => updateUse(row.original, checked)"
            />
          </template>
        </AppTable>
      </ContentSection>

      <section class="tree-image-settings-modal__preview" aria-label="이미지 미리보기">
        <div class="tree-image-settings-modal__preview-header">
          <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)" line-height="1">
            {{ previewTitle }}
          </Typography>
        </div>

        <div class="tree-image-settings-modal__preview-stage">
          <AppImageCarousel
            v-if="modelValue && rows.length"
            v-model:active-index="activeImageIndex"
            class="tree-image-settings-modal__carousel"
            :items="rows"
            :get-file-id="(row) => row.fileId"
            :item-key="(row) => row.id"
            :get-alt="(row) => row.imageName || '스테이션 이미지'"
            loop
            show-count
          />
        </div>
      </section>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'

import { uploadFile } from '@/apis/files/fileApi'
import {
  createMapImage,
  deleteMapImages,
  getMapImageList,
  type MapImageResponse,
  updateMapImage,
} from '@/apis/mapImages/mapImageApi'
import {
  AppButton,
  AppImageCarousel,
  AppInput,
  AppModal,
  AppSwitch,
  Typography,
} from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
} from '@/components/data-table'
import type { DataTableRowId } from '@/components/data-table/utils'
import { callApi } from '@/utils/api/callApi'

interface ImageStation {
  id: number
  code: string
  name: string
}

interface TreeImageRow extends AppTableEditableRow {
  fileId: number
  imageName: string
  sortOrder: number | ''
  isUse: boolean
}

const props = defineProps<{
  modelValue: boolean
  station: ImageStation | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const columns: AppTableColumn<TreeImageRow>[] = [
  { id: 'imageName', accessorKey: 'imageName', header: '이미지명' },
  { id: 'sortOrder', accessorKey: 'sortOrder', header: '순서', width: 80 },
  { id: 'isUse', accessorKey: 'isUse', header: '사용여부', width: 80 },
]

const tableRef = useTemplateRef<AppTableRef<TreeImageRow>>('tableRef')
const fileInputRef = useTemplateRef<HTMLInputElement>('fileInputRef')
const checkedRowIds = ref<DataTableRowId[]>([])
const activeImageIndex = ref(0)
const saving = ref(false)

const { rows, total, loading, page, pageSize, fetch } = useAppTableData<TreeImageRow>(
  async ({ page, pageSize }) => {
    const station = props.station
    if (!station) return { data: [], total: 0 }

    const result = await callApi(
      () =>
        getMapImageList({
          targetType: 'S',
          targetId: station.id,
          page: page - 1,
          size: pageSize,
          sort: ['sortOrder,asc'],
        }),
      { errorToast: { text: '이미지 목록을 불러오지 못했습니다.' } },
    )
    if (!result) return

    return { data: result.data.map(mapImageToRow), total: result.total }
  },
  { immediate: false, refreshOnSearch: false },
)

const selectedRow = computed(() => rows.value[activeImageIndex.value] ?? rows.value[0])
const selectedRowIds = computed(() => (selectedRow.value ? [selectedRow.value.id] : []))
const previewTitle = computed(() =>
  rows.value.length ? `사진${activeImageIndex.value + 1}` : '사진1',
)

watch(rows, () => {
  activeImageIndex.value = 0
})

function mapImageToRow(image: MapImageResponse): TreeImageRow {
  return {
    id: image.id,
    fileId: image.fileId,
    imageName: image.originalName ?? image.title ?? `이미지 ${image.id}`,
    sortOrder: image.sortOrder ?? '',
    isUse: image.isUse ?? true,
  }
}

function selectRow(row: TreeImageRow): void {
  const index = rows.value.findIndex((r) => r.id === row.id)
  if (index >= 0) activeImageIndex.value = index
}

function updateSortOrder(row: TreeImageRow, value: string): void {
  const numericValue = Number(value)

  row.sortOrder = value === '' || Number.isNaN(numericValue) ? '' : numericValue
  markRowChanged(row)
}

function updateUse(row: TreeImageRow, checked: boolean): void {
  row.isUse = checked
  markRowChanged(row)
}

function markRowChanged(row: TreeImageRow): void {
  tableRef.value?.markRowChangedAndActivateEdit(row)
}

function openFile(): void {
  fileInputRef.value?.click()
}

async function handleFileChange(event: Event): Promise<void> {
  const station = props.station
  if (!station || !(event.target instanceof HTMLInputElement)) return

  const file = event.target.files?.[0]
  event.target.value = ''

  if (!file) return

  const result = await callApi(
    async () => {
      const uploadedFile = await uploadFile(file)
      await createMapImage({
        fileId: uploadedFile.id,
        targetType: 'S',
        targetId: station.id,
        title: uploadedFile.originalName ?? file.name,
        sortOrder: total.value + 1,
      })

      return true
    },
    {
      successToast: { text: '이미지가 업로드되었습니다.' },
      errorToast: { text: '이미지를 업로드하지 못했습니다.' },
    },
  )

  if (result) {
    await fetch()
    emit('saved')
  }
}

async function handleDelete(): Promise<void> {
  const ids = checkedRowIds.value.filter((id): id is number => typeof id === 'number')
  if (!ids.length) return

  const result = await callApi(() => deleteMapImages(ids).then(() => true), {
    successToast: { text: '삭제되었습니다.' },
    errorToast: { text: '이미지를 삭제하지 못했습니다.' },
  })

  if (result) {
    await fetch()
    emit('saved')
  }
}

async function save(): Promise<void> {
  const station = props.station
  if (!station) return

  const changedRows = tableRef.value
    ?.getCheckedRows()
    .filter((row) => row.status === 'edited' || row.status === 'added')

  if (!changedRows?.length) {
    emit('update:modelValue', false)
    return
  }

  saving.value = true
  const result = await callApi(
    async () => {
      for (const row of changedRows) {
        await updateMapImage(row.id, {
          fileId: row.fileId,
          targetType: 'S',
          targetId: station.id,
          title: row.imageName,
          sortOrder: Number(row.sortOrder) || 1,
        })
      }

      return true
    },
    {
      successToast: { text: '저장되었습니다.' },
      errorToast: { text: '이미지 설정을 저장하지 못했습니다.' },
    },
  )
  saving.value = false

  if (!result) return

  emit('saved')
  emit('update:modelValue', false)
}

// 모달이 닫히면 stale 데이터를 비워 다음 열림 때 캐러셀이 잘못된 이미지를 미리 fetch하지 않도록 한다.
function handleClosed(): void {
  rows.value = []
  activeImageIndex.value = 0
  checkedRowIds.value = []
}
</script>

<style scoped lang="scss">
.tree-image-settings-modal {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  height: min(820px, calc(100vh - 156px));

  &__section {
    flex: 1 1 330px;
    min-height: 260px;
  }

  &__title {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  &__title-dot {
    width: 2px;
    height: 2px;
    background: var(--color-neutral-gray-500);
    border-radius: 999px;
  }

  &__file-input {
    display: none;
  }

  &__order-input {
    width: 100%;
  }

  &__preview {
    display: flex;
    flex: 0 0 492px;
    flex-direction: column;
    gap: 8px;
    min-height: 0;
    padding: 16px;
    background: var(--color-neutral-white);
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }

  &__preview-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }

  &__preview-stage {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }

  &__carousel {
    width: 100%;
    max-width: 656px;
    height: 100%;
  }
}
</style>
