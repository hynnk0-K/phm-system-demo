<template>
  <ContentSurface :padding="16">
    <ContentSection title="다국어 목록" class="i18n-table">
      <template #header-left>
        <FilterChips :chips="filterChips" @remove="emit('remove-filter', $event)" />
      </template>

      <template #header-right>
        <AppButton size="sm" tone="secondary" @click="addI18nRows">추가</AppButton>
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
        editable
        :get-row-id="(row) => row.id"
        :get-editable-row-ids="getI18nEditableRowIds"
        :get-selection-row-span="getCellRowSpan"
      >
        <template #edit-cell-i18nCode="{ row }">
          <AppInput
            v-if="row.original.status === 'added'"
            :model-value="row.original.i18nCode"
            size="sm"
            full-width
            placeholder="입력"
            @update:model-value="(value) => updateI18nCode(row.original, value)"
          />
          <template v-else>{{ row.original.i18nCode }}</template>
        </template>

        <template #cell-category="{ row }">
          {{ getCategoryLabel(row.original.category) }}
        </template>

        <template #edit-cell-category="{ row }">
          <AppSelect
            :model-value="row.original.category"
            :options="categoryOptions"
            size="sm"
            full-width
            placeholder="선택"
            @update:model-value="(value) => updateCategory(row.original, value)"
          />
        </template>

        <template #cell-lang="{ row }">
          {{ getLangLabel(row.original.lang) }}
        </template>

        <template #edit-cell-lang="{ row }">
          <AppSelect
            :model-value="row.original.lang"
            :options="languageOptions"
            size="sm"
            full-width
            @update:model-value="(value) => updateLang(row.original, value)"
          />
        </template>

        <template #edit-cell-i18nName="{ row }">
          <AppInput
            :model-value="row.original.i18nName"
            size="sm"
            full-width
            placeholder="입력"
            @update:model-value="(value) => updateField(row.original, 'i18nName', value)"
          />
        </template>

        <template #edit-cell-description="{ row }">
          <AppInput
            :model-value="row.original.description"
            size="sm"
            full-width
            placeholder="입력"
            @update:model-value="(value) => updateField(row.original, 'description', value)"
          />
        </template>

        <template #cell-useYn="{ row }">
          <AppSwitch
            :model-value="row.original.useYn"
            :aria-label="`${row.original.i18nCode || '다국어코드'} ${row.original.lang} 사용여부`"
            :disabled="!isEditing(row.original)"
            @update:model-value="(checked) => updateField(row.original, 'useYn', checked)"
          />
        </template>
      </AppTable>
    </ContentSection>
  </ContentSurface>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'

import {
  createI18nMessage,
  deleteI18nMessages,
  getI18nMessages,
  type I18nMessageRequest,
  type I18nMessageResponse,
  updateI18nMessage,
} from '@/apis/system/i18nMessagesApi'
import { AppButton, AppInput, AppSelect, AppSwitch } from '@/components/app'
import { FilterChips } from '@/components/common/filter'
import { ContentSection, ContentSurface } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import type { SearchFilterChip } from '@/composables/useSearchFilter'
import { type AppLocale, normalizeLocale, refreshLocaleMessages } from '@/i18n'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime } from '@/utils/date'

import type { I18nFilters } from './I18nFilter.vue'

interface I18nRow extends AppTableEditableRow {
  // 셀 병합/편집 활성화를 위한 ko/en 그룹 키
  groupKey: string
  i18nCode: string
  category: string
  lang: AppLocale
  i18nName: string
  description: string
  useYn: boolean
  createdAt: string
  createdBy: string
  updatedAt: string
  updatedBy: string
}

const props = defineProps<{
  appliedFilters: I18nFilters
  filterChips: SearchFilterChip[]
}>()

const emit = defineEmits<{
  'remove-filter': [key: string]
}>()

const tableRef = useTemplateRef<AppTableRef<I18nRow>>('tableRef')

// 카테고리/언어는 공통코드 그룹에서 옵션을 가져온다.
const { options: categoryOptions, getLabel: getCategoryLabel } = useCodeOptions('I18N_CATEGORY')
const { options: languageOptions, getLabel: getLangLabel } = useCodeOptions('LANGUAGE')

const columns: AppTableColumn<I18nRow>[] = [
  { id: 'status', accessorKey: 'status', header: '상태', width: 80, getCellRowSpan },
  {
    accessorKey: 'i18nCode',
    header: '다국어코드',
    width: 120,
    getCellRowSpan,
  },
  { accessorKey: 'category', header: '카테고리', width: 120 },
  { accessorKey: 'lang', header: '언어', width: 120 },
  { accessorKey: 'i18nName', header: '다국어명', width: 140 },
  { accessorKey: 'description', header: '설명', width: 140 },
  { id: 'useYn', accessorKey: 'useYn', header: '사용여부', width: 100 },
  { accessorKey: 'createdAt', header: '생성일', width: 136, getCellRowSpan },
  { accessorKey: 'createdBy', header: '생성자', width: 100, getCellRowSpan },
  { accessorKey: 'updatedAt', header: '수정일', width: 136, getCellRowSpan },
  { accessorKey: 'updatedBy', header: '수정자', width: 100, getCellRowSpan },
]

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<I18nRow>(
  async ({ page, pageSize }) => {
    const result = await callApi(
      () =>
        getI18nMessages({
          page: page - 1,
          size: pageSize,
          sort: ['code,asc'],
          code: props.appliedFilters.i18nCode || undefined,
          text: props.appliedFilters.i18nName || undefined,
        }),
      {
        errorToast: { text: '다국어 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
)

function mapResponseToRow(item: I18nMessageResponse): I18nRow {
  return {
    id: item.id,
    groupKey: item.code,
    i18nCode: item.code,
    category: item.category ?? '',
    lang: normalizeLocale(item.lang),
    i18nName: item.text,
    description: item.description ?? '',
    useYn: item.isUse ?? false,
    createdAt: formatDateTime(item.createdAt),
    createdBy: item.createdByName ?? item.createdBy ?? '',
    updatedAt: formatDateTime(item.updatedAt),
    updatedBy: item.updatedByName ?? item.updatedBy ?? '',
  }
}

const { hasCheckedRows, isEditing, updateField, addRow, deleteCheckedRows, getCheckedRows } =
  useAppTableEditing<I18nRow>({
    tableRef,
    rows,
    total,
    refresh,
    createRow: () => ({
      i18nCode: '',
      category: '',
      lang: 'ko',
      i18nName: '',
      description: '',
      useYn: true,
      createdAt: '',
      createdBy: '',
      updatedAt: '',
      updatedBy: '',
    }),
  })

// 추가 행은 code가 비어 있어 code로 쌍을 묶을 수 없으므로 쌍별 고유 그룹 키를 부여한다.
let addedGroupSeq = 0

// 다국어 코드 하나당 ko/en 두 행을 한 쌍으로 추가한다.
function addI18nRows(): void {
  addedGroupSeq += 1
  const groupKey = `added:${addedGroupSeq}`
  addRow({ lang: 'ko', groupKey })
  addRow({ lang: 'en', groupKey })
}

function toI18nMessageRequest(row: I18nRow): I18nMessageRequest {
  return {
    category: row.category.trim() || undefined,
    lang: row.lang,
    code: row.i18nCode.trim(),
    text: row.i18nName.trim(),
    description: row.description.trim() || undefined,
    isUse: row.useYn,
  }
}

async function handleDelete(): Promise<void> {
  await deleteCheckedRows({
    onDelete: async ({ rows: checkedRows }) => {
      // 서버에 존재하는 행만 코드 기준으로 삭제 요청한다(동일 code의 모든 언어 행이 함께 삭제됨).
      const codes = [
        ...new Set(
          checkedRows
            .filter((row) => row.status !== 'added' && row.i18nCode.trim())
            .map((row) => row.i18nCode.trim()),
        ),
      ]
      if (!codes.length) return true

      const result = await callApi(
        async () => {
          await deleteI18nMessages(codes)
          return true
        },
        {
          successToast: { text: '삭제되었습니다.' },
          errorToast: { text: '다국어 메시지를 삭제하지 못했습니다.' },
        },
      )

      if (result) {
        await refreshLocaleMessages()
      }

      return result ?? false
    },
  })
}

async function handleSave(): Promise<void> {
  const targetRows = getCheckedRows().filter(
    (row) =>
      (row.status === 'added' || row.status === 'edited') &&
      row.i18nCode.trim() &&
      row.i18nName.trim(),
  )

  if (!targetRows.length) {
    return
  }

  const result = await callApi(
    async () => {
      for (const row of targetRows) {
        const payload = toI18nMessageRequest(row)

        if (row.status === 'added') {
          await createI18nMessage(payload)
        } else {
          await updateI18nMessage(row.id, payload)
        }
      }

      return true
    },
    {
      successToast: { text: '저장되었습니다.' },
      errorToast: { text: '다국어 메시지를 저장하지 못했습니다.' },
    },
  )

  if (result) {
    // 표 재조회와 라이브 t() 번역 갱신은 독립적이라 병렬 실행한다.
    await Promise.all([refresh(), refreshLocaleMessages()])
  }
}

// 코드/상태/생성·수정 정보는 같은 그룹(ko/en 한 쌍)의 행을 셀 병합해 한 번만 표시한다.
function getCellRowSpan({
  row,
  rowIndex,
  rows,
}: {
  row: I18nRow
  rowIndex: number
  rows: I18nRow[]
}): number {
  if (rows[rowIndex - 1]?.groupKey === row.groupKey) {
    return 0
  }

  return rows[rowIndex + 1]?.groupKey === row.groupKey ? 2 : 1
}

function getI18nEditableRowIds(row: I18nRow, rows: I18nRow[]): number[] {
  return rows.filter((item) => item.groupKey === row.groupKey).map((item) => item.id)
}

// 다국어 코드는 같은 그룹(ko/en 한 쌍)의 모든 언어 행에 함께 반영한다.
function updateI18nCode(row: I18nRow, value: string): void {
  rows.value
    .filter((item) => item.groupKey === row.groupKey)
    .forEach((item) => updateField(item, 'i18nCode', value))
}

function updateCategory(row: I18nRow, value: string | number | undefined): void {
  updateField(row, 'category', typeof value === 'string' ? value : '')
}

function toLangValue(value: string | number | undefined): AppLocale | undefined {
  return value === 'ko' || value === 'en' ? value : undefined
}

function updateLang(row: I18nRow, value: string | number | undefined): void {
  const lang = toLangValue(value)
  if (lang) updateField(row, 'lang', lang)
}
</script>

<style scoped lang="scss">
.i18n-table {
  height: 100%;
}
</style>
