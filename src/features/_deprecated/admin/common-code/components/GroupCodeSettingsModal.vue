<template>
  <AppModal
    :model-value="modelValue"
    title="그룹코드 설정"
    width="900px"
    cancel-label="취소"
    confirm-label="저장"
    @confirm="save"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="group-code-settings-modal">
      <ContentSection title="그룹코드 목록" class="group-code-settings-modal__content">
        <template #header-right>
          <AppButton
            variant="line"
            tone="danger"
            size="sm"
            :disabled="!checkedRowIds.length"
            @click="handleDelete"
          >
            삭제
          </AppButton>
          <AppButton tone="secondary" size="sm" @click="() => addRow()">추가</AppButton>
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
          selectable
          editable
          edit-status
          hide-footer
          :get-row-id="(row) => row.id"
          :get-row-selection-label="(row) => `${row.code || '그룹코드'} 선택`"
        >
          <template #edit-cell-code="{ row }">
            <AppInput
              :model-value="row.original.code"
              :error="hasFieldError(row.original, 'code')"
              error-message=""
              size="sm"
              full-width
              placeholder="입력"
              @update:model-value="(value) => updateField(row.original, 'code', value)"
            />
          </template>

          <template #cell-useYn="{ row }">
            <AppSwitch
              :model-value="row.original.useYn"
              :disabled="!isEditing(row.original)"
              :aria-label="`${row.original.code || '그룹코드'} 사용여부`"
              @update:model-value="(checked) => updateField(row.original, 'useYn', checked)"
            />
          </template>
        </AppTable>
      </ContentSection>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'

import {
  type CodeGroupResponse,
  createCodeGroup,
  deleteCodeGroups,
  getCodeGroups,
  updateCodeGroup,
} from '@/apis/system/codesApi'
import { AppButton, AppInput, AppModal, AppSwitch } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import type { DataTableRowId } from '@/components/data-table/utils'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime } from '@/utils/date'

interface GroupCodeSettingsRow extends AppTableEditableRow {
  code: string
  createdBy: string
  createdAt: string
  updatedBy: string
  updatedAt: string
  useYn: boolean
}

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  saved: []
}>()

const checkedRowIds = ref<DataTableRowId[]>([])
const tableRef = useTemplateRef<AppTableRef<GroupCodeSettingsRow>>('tableRef')

const columns: AppTableColumn<GroupCodeSettingsRow>[] = [
  { id: 'code', accessorKey: 'code', header: '그룹코드' },
  { id: 'useYn', accessorKey: 'useYn', header: '사용여부', width: 80 },
  { accessorKey: 'createdBy', header: '등록자', width: 80 },
  { accessorKey: 'createdAt', header: '등록일시', width: 120 },
  { accessorKey: 'updatedBy', header: '수정자', width: 80 },
  { accessorKey: 'updatedAt', header: '수정일시', width: 120 },
]

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<GroupCodeSettingsRow>(
  async ({ page, pageSize }) => {
    const result = await callApi(() => getCodeGroups({ page: page - 1, size: pageSize }), {
      errorToast: { text: '그룹코드 목록을 불러오지 못했습니다.' },
    })

    if (!result) return

    return {
      data: result.data.map(mapGroupResponseToRow),
      total: result.total,
    }
  },
  { immediate: false },
)

function mapGroupResponseToRow(group: CodeGroupResponse): GroupCodeSettingsRow {
  return {
    id: group.id,
    code: group.code,
    createdBy: group.createdByName ?? group.createdBy ?? '',
    createdAt: formatDateTime(group.createdAt),
    updatedBy: group.updatedByName ?? group.updatedBy ?? '',
    updatedAt: formatDateTime(group.updatedAt),
    useYn: group.isUse ?? false,
  }
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) {
      return
    }

    checkedRowIds.value = []
    refresh()
  },
)

const {
  isEditing,
  updateField,
  addRow,
  deleteCheckedRows,
  getCheckedRows,
  saveCheckedRows,
  hasFieldError,
} = useAppTableEditing<GroupCodeSettingsRow>({
  tableRef,
  rows,
  total,
  refresh,
  createRow: () => ({
    code: '',
    createdBy: '',
    createdAt: '',
    updatedBy: '',
    updatedAt: '',
    useYn: true,
  }),
})

async function handleDelete(): Promise<void> {
  const deleted = await deleteCheckedRows({
    request: (ids) => deleteCodeGroups(ids),
  })

  if (deleted) {
    emit('saved')
  }
}

async function save(): Promise<void> {
  // 변경된(추가/수정) 체크 행이 없으면 저장 없이 닫는다.
  const hasChanges = getCheckedRows().some(
    (row) => row.status === 'added' || row.status === 'edited',
  )

  if (!hasChanges) {
    emit('update:modelValue', false)
    return
  }

  const saved = await saveCheckedRows({
    requiredFields: ['code'],
    toPayload: (row) => ({ code: row.code.trim(), isUse: row.useYn }),
    create: (payload) => createCodeGroup(payload),
    update: (id, payload) => updateCodeGroup(id, payload),
  })

  if (saved) {
    emit('saved')
    emit('update:modelValue', false)
  }
}
</script>

<style scoped lang="scss">
.group-code-settings-modal {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 420px;
  min-width: 0;

  &__content {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }
}
</style>
