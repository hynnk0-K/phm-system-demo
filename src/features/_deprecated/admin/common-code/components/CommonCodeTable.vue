<template>
  <ContentSection title="공통코드 목록" class="common-code-table">
    <template #header-right>
      <AppButton size="sm" tone="secondary" @click="() => addRow()">추가</AppButton>
      <AppButton
        size="sm"
        tone="danger"
        variant="line"
        :disabled="!hasCheckedRows"
        @click="handleDelete"
      >
        삭제
      </AppButton>
      <AppButton size="sm" :disabled="!hasCheckedRows" @click="handleSave">저장</AppButton>
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      selectable
      row-clickable
      editable
      edit-status
      :get-row-id="(row) => row.id"
    >
      <template #edit-cell-code="{ row }">
        <AppInput
          :model-value="row.original.code"
          :error="hasFieldError(row.original, 'code')"
          error-message=""
          placeholder="입력"
          full-width
          @update:model-value="(value) => updateField(row.original, 'code', value)"
        />
      </template>

      <template #edit-cell-sortOrder="{ row }">
        <AppInput
          :model-value="String(row.original.sortOrder)"
          type="number"
          placeholder="입력"
          full-width
          @update:model-value="
            (value) => updateField(row.original, 'sortOrder', parseSortOrder(value))
          "
        />
      </template>

      <template #cell-i18nCode="{ row }">
        <AppButton
          variant="text"
          size="sm"
          color="var(--color-primary-500)"
          class="common-code-table__cell-link"
          @click.stop="openI18nMappingModal(row.original)"
        >
          {{ row.original.i18nCode || '선택' }}
        </AppButton>
      </template>

      <template #cell-useYn="{ row }">
        <AppSwitch
          :model-value="row.original.useYn"
          :disabled="!isEditing(row.original)"
          @update:model-value="(checked) => updateField(row.original, 'useYn', checked)"
        />
      </template>
    </AppTable>

    <I18nCodeMappingModal
      v-model="i18nMappingModalOpen"
      :i18n-code="selectedI18nCode"
      :i18n-name="selectedI18nName"
      @save="handleI18nMappingSave"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  type CodeRequest,
  type CodeResponse,
  createCode,
  deleteCodes,
  getCodes,
  updateCode,
} from '@/apis/system/codesApi'
import { AppButton, AppInput, AppSwitch } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeGroupStore } from '@/stores/codeGroups'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime } from '@/utils/date'

import I18nCodeMappingModal from './I18nCodeMappingModal.vue'

interface CodeRow extends AppTableEditableRow {
  groupCode: string
  code: string
  i18nCode: string
  codeName: string
  sortOrder: number | ''
  useYn: boolean
  createdBy: string
  createdAt: string
  updatedBy: string
  updatedAt: string
}

const props = defineProps<{
  groupCode?: string
}>()

const { t, te } = useI18n()
const codeGroupStore = useCodeGroupStore()

const tableRef = useTemplateRef<AppTableRef<CodeRow>>('tableRef')
const i18nMappingModalOpen = ref(false)
const selectedI18nCode = ref('')
const selectedI18nName = ref('')
let i18nMappingTargetRow: CodeRow | null = null

const columns: AppTableColumn<CodeRow>[] = [
  { accessorKey: 'groupCode', header: '그룹코드', width: 88 },
  { id: 'code', accessorKey: 'code', header: '공통코드', width: 88 },
  {
    id: 'i18nCode',
    accessorKey: 'i18nCode',
    header: '다국어코드',
    width: 92,
  },
  { accessorKey: 'codeName', header: '코드명', width: 120 },
  {
    id: 'sortOrder',
    accessorKey: 'sortOrder',
    header: '정렬순서',
    width: 86,
  },
  { id: 'useYn', accessorKey: 'useYn', header: '사용여부', width: 86 },
  { accessorKey: 'createdBy', header: '등록자', width: 74 },
  { accessorKey: 'createdAt', header: '등록일시', width: 126 },
  { accessorKey: 'updatedBy', header: '수정자', width: 74 },
  { accessorKey: 'updatedAt', header: '수정일시', width: 126 },
]

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<CodeRow>(
  async ({ page, pageSize }) => {
    const result = await callApi(
      () =>
        getCodes({
          page: page - 1,
          size: pageSize,
          groupCode: props.groupCode || undefined,
          sort: ['sortOrder,asc'],
        }),
      {
        errorToast: { text: '공통코드 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return
    return { data: result.data.map(mapCodeResponseToRow), total: result.total }
  },
  {
    refreshDeps: () => [props.groupCode],
  },
)

// 코드명은 i18nCode에 매핑된 다국어 메시지 텍스트로 표시
function resolveCodeName(i18nCode?: string): string {
  return i18nCode && te(i18nCode) ? t(i18nCode) : ''
}

function mapCodeResponseToRow(item: CodeResponse): CodeRow {
  return {
    id: item.id,
    groupCode: item.groupCode,
    code: item.code,
    i18nCode: item.i18nCode ?? '',
    codeName: resolveCodeName(item.i18nCode),
    sortOrder: item.sortOrder ?? '',
    useYn: item.isUse ?? false,
    createdBy: item.createdByName ?? item.createdBy ?? '',
    createdAt: formatDateTime(item.createdAt),
    updatedBy: item.updatedByName ?? item.updatedBy ?? '',
    updatedAt: formatDateTime(item.updatedAt),
  }
}

const {
  hasCheckedRows,
  isEditing,
  updateField,
  addRow,
  deleteCheckedRows,
  saveCheckedRows,
  hasFieldError,
} = useAppTableEditing<CodeRow>({
  tableRef,
  rows,
  total,
  refresh,
  createRow: () => ({
    groupCode: props.groupCode ?? '',
    code: '',
    i18nCode: '',
    codeName: '',
    sortOrder: '',
    useYn: true,
    createdBy: '',
    createdAt: '',
    updatedBy: '',
    updatedAt: '',
  }),
})

function parseSortOrder(value: string): CodeRow['sortOrder'] {
  const nextSortOrder = Number(value)

  return value === '' || Number.isNaN(nextSortOrder) ? '' : nextSortOrder
}

function toCodeRequest(row: CodeRow): CodeRequest {
  return {
    groupCode: row.groupCode,
    code: row.code,
    i18nCode: row.i18nCode || undefined,
    sortOrder: typeof row.sortOrder === 'number' ? row.sortOrder : undefined,
    isUse: row.useYn,
  }
}

async function handleDelete(): Promise<void> {
  const deleted = await deleteCheckedRows({ request: (ids) => deleteCodes(ids) })

  if (deleted) {
    codeGroupStore.invalidate()
  }
}

async function handleSave(): Promise<void> {
  const saved = await saveCheckedRows({
    requiredFields: ['code'],
    toPayload: toCodeRequest,
    create: (payload) => createCode(payload),
    update: (id, payload) => updateCode(id, payload),
  })

  if (saved) {
    codeGroupStore.invalidate()
  }
}

function openI18nMappingModal(row: CodeRow): void {
  i18nMappingTargetRow = row
  selectedI18nCode.value = row.i18nCode
  selectedI18nName.value = row.codeName
  i18nMappingModalOpen.value = true
}

function handleI18nMappingSave(mapping: { i18nCode: string; i18nName: string }): void {
  if (!i18nMappingTargetRow) {
    return
  }

  updateField(i18nMappingTargetRow, 'i18nCode', mapping.i18nCode)
  updateField(i18nMappingTargetRow, 'codeName', mapping.i18nName)
  i18nMappingTargetRow = null
}
</script>

<style scoped lang="scss">
.common-code-table {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;

  &__cell-link {
    text-decoration: underline;
  }
}
</style>
