<template>
  <ContentSection title="메뉴 하위목록" class="menu-child-table">
    <template #header-right>
      <AppButton size="sm" tone="secondary" :disabled="!selectedMenuCode" @click="() => addRow()">
        추가
      </AppButton>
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
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      selectable
      editable
      edit-status
      hide-footer
      :get-row-id="(row) => row.id"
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

      <template #edit-cell-url="{ row }">
        <AppInput
          :model-value="row.original.url"
          placeholder="입력"
          full-width
          @update:model-value="(value) => updateField(row.original, 'url', value)"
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

      <template #empty>
        <Typography variant="body-md-r" color="var(--color-neutral-gray-500)">
          {{ selectedMenuCode ? '하위 메뉴가 없습니다.' : '좌측에서 메뉴를 선택하세요.' }}
        </Typography>
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  createMenu,
  deleteMenus,
  getMenuTree,
  type MenuRequest,
  type MenuTreeResponse,
  updateMenu,
} from '@/apis/system/menusApi'
import { AppButton, AppInput, AppSelect, AppSwitch } from '@/components/app'
import Typography from '@/components/app/Typography.vue'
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

interface MenuChildRow extends AppTableEditableRow {
  menuName: string
  code: string
  i18nCode: string
  // 설명은 메뉴 API 스키마에 필드가 없어 비저장 표시용이다.
  description: string
  menuType: string
  url: string
  target: string
  sortOrder: number | ''
  parentMenuName: string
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

const { t, te } = useI18n()
const menuStore = useMenuStore()

const { options: menuTypeOptions, getLabel: menuTypeLabel } = useCodeOptions('MENU_TYPE')
const { options: menuTargetOptions, getLabel: menuTargetLabel } = useCodeOptions('MENU_TARGET')

const tableRef = useTemplateRef<AppTableRef<MenuChildRow>>('tableRef')

const selectedParentMenuId = ref<number | undefined>(undefined)

const columns: AppTableColumn<MenuChildRow>[] = [
  { accessorKey: 'menuName', header: '메뉴명', width: 120 },
  { accessorKey: 'code', header: '메뉴코드', width: 96 },
  { id: 'i18nCode', accessorKey: 'i18nCode', header: '다국어코드', width: 110 },
  { accessorKey: 'description', header: '설명', width: 120 },
  { id: 'menuType', accessorKey: 'menuType', header: '메뉴유형', width: 100 },
  { id: 'url', accessorKey: 'url', header: '라우트경로', width: 140 },
  { id: 'target', accessorKey: 'target', header: '열기방식', width: 96 },
  { id: 'sortOrder', accessorKey: 'sortOrder', header: '정렬순서', width: 86 },
  { accessorKey: 'parentMenuName', header: '상위메뉴명', width: 120 },
  { id: 'isUse', accessorKey: 'isUse', header: '사용여부', width: 86 },
  { accessorKey: 'createdBy', header: '등록자', width: 74 },
  { accessorKey: 'createdAt', header: '등록일시', width: 126 },
  { accessorKey: 'updatedBy', header: '수정자', width: 74 },
  { accessorKey: 'updatedAt', header: '수정일시', width: 126 },
]

function resolveMenuName(i18nCode?: string): string {
  return i18nCode && te(i18nCode) ? t(i18nCode) : ''
}

// 트리에서 코드로 노드를 찾는다(재귀).
function findMenuNode(nodes: MenuTreeResponse[], code: string): MenuTreeResponse | undefined {
  for (const node of nodes) {
    if (node.code === code) return node
    const found = node.children && findMenuNode(node.children, code)
    if (found) return found
  }
  return undefined
}

function mapTreeToRow(item: MenuTreeResponse, parentMenuName: string): MenuChildRow {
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
    parentMenuName,
    isUse: item.isUse ?? false,
    parentCode: item.parentCode ?? '',
    createdBy: item.createdBy ?? '',
    createdAt: formatDateTime(item.createdAt),
    updatedBy: item.updatedBy ?? '',
    updatedAt: formatDateTime(item.updatedAt),
  }
}

const { rows, total, loading, refresh } = useAppTableData<MenuChildRow>(
  async () => {
    if (!props.selectedMenuCode) return { data: [], total: 0 }

    const tree = await callApi(() => getMenuTree(), {
      errorToast: { text: '하위 메뉴를 불러오지 못했습니다.' },
    })
    if (!tree) return

    const parent = findMenuNode(tree, props.selectedMenuCode)
    if (!parent) return { data: [], total: 0 }

    selectedParentMenuId.value = parent.id
    const parentMenuName = resolveMenuName(parent.i18nCode)
    const children = (parent.children ?? []).map((child) => mapTreeToRow(child, parentMenuName))

    return { data: children, total: children.length }
  },
  {
    refreshDeps: () => [props.selectedMenuCode],
  },
)

const {
  hasCheckedRows,
  isEditing,
  updateField,
  addRow,
  deleteCheckedRows,
  saveCheckedRows,
  hasFieldError,
} = useAppTableEditing<MenuChildRow>({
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
    parentMenuName: '',
    isUse: true,
    parentCode: props.selectedMenuCode ?? '',
    createdBy: '',
    createdAt: '',
    updatedBy: '',
    updatedAt: '',
  }),
})

// 다국어코드 변경 시 메뉴명(i18n 파생값)도 함께 갱신한다.
function updateI18nCode(row: MenuChildRow, value: string): void {
  updateField(row, 'i18nCode', value)
  updateField(row, 'menuName', resolveMenuName(value))
}

function parseSortOrder(value: string): MenuChildRow['sortOrder'] {
  const nextSortOrder = Number(value)

  return value === '' || Number.isNaN(nextSortOrder) ? '' : nextSortOrder
}

function toMenuRequest(row: MenuChildRow): MenuRequest {
  return {
    parentMenuId: selectedParentMenuId.value,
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
.menu-child-table {
  height: 100%;
}
</style>
