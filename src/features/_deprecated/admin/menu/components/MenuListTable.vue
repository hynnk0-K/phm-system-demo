<template>
  <ContentSection title="메뉴 목록" class="menu-list-table">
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
      :selected-row-ids="selectedRowIds"
      @row-click="(row) => emit('update:selectedMenuCode', row.code)"
    >
      <template #edit-cell-i18nCode="{ row }">
        <AppInput
          :model-value="row.original.i18nCode"
          :error="hasFieldError(row.original, 'i18nCode')"
          error-message=""
          placeholder="입력"
          full-width
          @update:model-value="(value) => updateI18nCode(row.original, value)"
        />
      </template>

      <template #cell-menuType="{ row }">
        {{ menuTypeLabel(row.original.menuType) }}
      </template>

      <template #edit-cell-menuType="{ row }">
        <AppSelect
          :model-value="row.original.menuType"
          :options="menuTypeOptions"
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="(value) => updateField(row.original, 'menuType', value)"
        />
      </template>

      <template #edit-cell-url="{ row }">
        <AppInput
          :model-value="row.original.url"
          placeholder="입력"
          full-width
          @update:model-value="(value) => updateField(row.original, 'url', value)"
        />
      </template>

      <template #cell-target="{ row }">
        {{ menuTargetLabel(row.original.target) }}
      </template>

      <template #edit-cell-target="{ row }">
        <AppSelect
          :model-value="row.original.target"
          :options="menuTargetOptions"
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="(value) => updateField(row.original, 'target', value)"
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

      <template #cell-isUse="{ row }">
        <AppSwitch
          :model-value="row.original.isUse"
          :disabled="!isEditing(row.original)"
          @update:model-value="(checked) => updateField(row.original, 'isUse', checked)"
        />
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createMenu,
  deleteMenus,
  getMenuList,
  type MenuRequest,
  type MenuResponse,
  updateMenu,
} from '@/apis/system/menusApi'
import { AppButton, AppInput, AppSelect, AppSwitch } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableEditableRow,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useMenuStore } from '@/stores/menu'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime } from '@/utils/date'

interface MenuRow extends AppTableEditableRow {
  // 메뉴코드(code)와 메뉴명(i18n 변환)은 서버 발급/파생값이라 읽기 전용이다.
  menuName: string
  code: string
  i18nCode: string
  // 설명은 메뉴 API 스키마(MenuRequest/MenuResponse)에 필드가 없어 비저장 표시용이다.
  description: string
  menuType: string
  url: string
  target: string
  sortOrder: number | ''
  isUse: boolean
  parentCode: string
  createdBy: string
  createdAt: string
  updatedBy: string
  updatedAt: string
}

const props = defineProps<{
  selectedMenuCode?: string
}>()

const emit = defineEmits<{
  'update:selectedMenuCode': [code: string]
}>()

const { t, te } = useI18n()
const menuStore = useMenuStore()

const { options: menuTypeOptions, getLabel: menuTypeLabel } = useCodeOptions('MENU_TYPE')
const { options: menuTargetOptions, getLabel: menuTargetLabel } = useCodeOptions('MENU_TARGET')

const tableRef = useTemplateRef<AppTableRef<MenuRow>>('tableRef')

const columns: AppTableColumn<MenuRow>[] = [
  { accessorKey: 'menuName', header: '메뉴명', width: 120 },
  { accessorKey: 'code', header: '메뉴코드', width: 96 },
  { id: 'i18nCode', accessorKey: 'i18nCode', header: '다국어코드', width: 110 },
  { accessorKey: 'description', header: '설명', width: 120 },
  { id: 'menuType', accessorKey: 'menuType', header: '메뉴유형', width: 100 },
  { id: 'url', accessorKey: 'url', header: '라우트경로', width: 140 },
  { id: 'target', accessorKey: 'target', header: '열기방식', width: 96 },
  { id: 'sortOrder', accessorKey: 'sortOrder', header: '정렬순서', width: 86 },
  { id: 'isUse', accessorKey: 'isUse', header: '사용여부', width: 86 },
  { accessorKey: 'createdBy', header: '등록자', width: 74 },
  { accessorKey: 'createdAt', header: '등록일시', width: 126 },
  { accessorKey: 'updatedBy', header: '수정자', width: 74 },
  { accessorKey: 'updatedAt', header: '수정일시', width: 126 },
]

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<MenuRow>(
  async ({ page, pageSize }) => {
    const result = await callApi(
      () => getMenuList({ page: page - 1, size: pageSize, sort: ['sortOrder,asc'] }),
      {
        errorToast: { text: '메뉴 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
)

// 메뉴명은 i18nCode에 매핑된 다국어 메시지로 표시한다(읽기 전용).
function resolveMenuName(i18nCode?: string): string {
  return i18nCode && te(i18nCode) ? t(i18nCode) : ''
}

function mapResponseToRow(item: MenuResponse): MenuRow {
  return {
    id: item.id,
    menuName: resolveMenuName(item.i18nCode),
    code: item.code,
    i18nCode: item.i18nCode ?? '',
    description: '',
    menuType: item.menuType ?? '',
    url: item.url ?? '',
    target: item.target ?? '',
    sortOrder: item.sortOrder ?? '',
    isUse: item.isUse ?? false,
    parentCode: item.parentCode ?? '',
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
} = useAppTableEditing<MenuRow>({
  tableRef,
  rows,
  total,
  refresh,
  createRow: () => ({
    menuName: '',
    code: '',
    i18nCode: '',
    description: '',
    menuType: '',
    url: '',
    target: '',
    sortOrder: '',
    isUse: true,
    parentCode: '',
    createdBy: '',
    createdAt: '',
    updatedBy: '',
    updatedAt: '',
  }),
})

// 선택된 메뉴(우측 하위목록 기준) 하이라이트용 row id
const selectedRowIds = computed(() =>
  rows.value.filter((row) => row.code && row.code === props.selectedMenuCode).map((row) => row.id),
)

// 다국어코드 변경 시 메뉴명(i18n 파생값)도 함께 갱신한다.
function updateI18nCode(row: MenuRow, value: string): void {
  updateField(row, 'i18nCode', value)
  updateField(row, 'menuName', resolveMenuName(value))
}

function parseSortOrder(value: string): MenuRow['sortOrder'] {
  const nextSortOrder = Number(value)

  return value === '' || Number.isNaN(nextSortOrder) ? '' : nextSortOrder
}

function resolveParentMenuId(parentCode: string): number | undefined {
  if (!parentCode) return undefined
  return rows.value.find((item) => item.code === parentCode)?.id
}

function toMenuRequest(row: MenuRow): MenuRequest {
  return {
    parentMenuId: resolveParentMenuId(row.parentCode),
    i18nCode: row.i18nCode || undefined,
    menuType: row.menuType || undefined,
    url: row.url || undefined,
    target: row.target || undefined,
    sortOrder: typeof row.sortOrder === 'number' ? row.sortOrder : undefined,
    isUse: row.isUse,
  }
}

async function handleDelete(): Promise<void> {
  const deleted = await deleteCheckedRows({ request: (ids) => deleteMenus(ids) })

  if (deleted) {
    // 메뉴 변경 → 헤더 메뉴(/me 기반) 최신화
    await menuStore.reload()
  }
}

async function handleSave(): Promise<void> {
  const saved = await saveCheckedRows({
    requiredFields: ['i18nCode'],
    toPayload: toMenuRequest,
    create: (payload) => createMenu(payload),
    update: (id, payload) => updateMenu(id, payload),
  })

  if (saved) {
    // 메뉴 변경 → 헤더 메뉴(/me 기반) 최신화
    await menuStore.reload()
  }
}
</script>

<style scoped lang="scss">
.menu-list-table {
  height: 100%;
}
</style>
