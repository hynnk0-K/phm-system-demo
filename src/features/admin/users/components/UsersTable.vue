<template>
  <ContentSection title="사용자 목록" class="users-table">
    <template #header-right>
      <AppButton
        class="users-table__action-button"
        size="sm"
        variant="ghost"
        @click="() => addRow()"
      >
        <span class="users-table__button-content">
          추가
          <Icon name="add" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="users-table__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleDelete"
      >
        <span class="users-table__button-content">
          삭제
          <Icon name="delete" :size="16" color="currentColor" />
        </span>
      </AppButton>
      <AppButton
        class="users-table__action-button"
        size="sm"
        variant="ghost"
        :disabled="!hasCheckedRows"
        @click="handleSave"
      >
        <span class="users-table__button-content">
          저장
          <Icon name="save" :size="16" color="currentColor" />
        </span>
      </AppButton>
    </template>

    <AppTable
      ref="tableRef"
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      :error="error"
      :get-row-id="(row) => row.id"
      selectable
      editable
      edit-status
    >
      <!-- 사번  -->
      <template #edit-cell-empNo="{ row }">
        <AppInput
          v-if="row.original.status === 'added'"
          :model-value="row.original.empNo"
          size="sm"
          full-width
          placeholder="입력"
          :error="hasFieldError(row.original, 'empNo')"
          error-message=""
          @update:model-value="(value) => updateField(row.original, 'empNo', value)"
        />
        <template v-else>{{ row.original.empNo }}</template>
      </template>

      <!-- 사용자명 -->
      <template #edit-cell-name="{ row }">
        <AppInput
          :model-value="row.original.name"
          size="sm"
          full-width
          placeholder="입력"
          :error="hasFieldError(row.original, 'name')"
          error-message=""
          @update:model-value="(value) => updateField(row.original, 'name', value)"
        />
      </template>

      <!-- 공장 -->
      <template #cell-plantCode="{ row }">
        {{ plantLabel(row.original.plantCode) }}
      </template>
      <template #edit-cell-plantCode="{ row }">
        <AppSelect
          :model-value="row.original.plantCode"
          :options="plantOptions"
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="(value) => updateField(row.original, 'plantCode', value ?? '')"
        />
      </template>

      <!-- 역할 -->
      <template #cell-roleCode="{ row }">
        {{ roleLabel(row.original.roleCode) }}
      </template>
      <template #edit-cell-roleCode="{ row }">
        <AppSelect
          :model-value="row.original.roleCode"
          :options="roleOptions"
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="(value) => updateField(row.original, 'roleCode', value ?? '')"
        />
      </template>

      <!-- 메인라인(권한) -->
      <template #cell-manageShop="{ row }">
        {{ shopLabels(row.original.manageShop) }}
      </template>
      <template #edit-cell-manageShop="{ row }">
        <AppSelect
          :model-value="row.original.manageShop"
          :options="shopOptions"
          multiple
          size="sm"
          full-width
          placeholder="선택"
          @update:model-value="(value) => updateField(row.original, 'manageShop', value)"
        />
      </template>

      <!-- 이메일 -->
      <template #edit-cell-email="{ row }">
        <AppInput
          :model-value="row.original.email"
          size="sm"
          full-width
          placeholder="입력"
          @update:model-value="(value) => updateField(row.original, 'email', value)"
        />
      </template>

      <!-- 리포트수신여부 -->
      <template #cell-isReportRecipient="{ row }">
        <AppSwitch :model-value="row.original.isReportRecipient" disabled />
      </template>
      <template #edit-cell-isReportRecipient="{ row }">
        <AppSwitch
          :model-value="row.original.isReportRecipient"
          @update:model-value="(checked) => updateField(row.original, 'isReportRecipient', checked)"
        />
      </template>

      <!-- 계정잠금 (읽기 전용) -->
      <template #cell-isAccountLocked="{ row }">
        <AppChip
          :variant="row.original.isAccountLocked ? 'alert' : 'normal'"
          :label="row.original.isAccountLocked ? '잠금' : '정상'"
        />
      </template>
      <template #edit-cell-isAccountLocked="{ row }">
        <AppChip
          :variant="row.original.isAccountLocked ? 'alert' : 'normal'"
          :label="row.original.isAccountLocked ? '잠금' : '정상'"
        />
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'

import { getPlantList } from '@/apis/plants/plantApi'
import {
  createUser,
  deleteUsers,
  getUserList,
  updateUser,
  type UserRequest,
  type UserResponse,
} from '@/apis/users/userApi'
import { AppButton, AppChip, AppInput, AppSelect, AppSwitch, Icon } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import {
  AppTable,
  type AppTableColumn,
  type AppTableRef,
  useAppTableData,
  useAppTableEditing,
} from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { callApi } from '@/utils/api/callApi'
import { optionalText, toValuesParam } from '@/utils/convert'
import { formatDateTime } from '@/utils/date'

import type { RoleOption, UserFilters, UserRow } from '../types'

interface SelectOption {
  value: string
  label: string
}

const props = defineProps<{
  appliedFilters: UserFilters
  roleOptions: RoleOption[]
}>()

const tableRef = useTemplateRef<AppTableRef<UserRow>>('tableRef')

const plantOptions = ref<SelectOption[]>([])
const plantLabelMap = ref<Map<string, string>>(new Map())
const { options: shopOptions, getLabel: shopLabel } = useCodeOptions('MANAGE_SHOP')

const roleLabelMap = computed(
  () => new Map(props.roleOptions.map((option) => [option.value, option.label])),
)

function roleLabel(code: string): string {
  return roleLabelMap.value.get(code) ?? code
}

function plantLabel(code: string): string {
  return plantLabelMap.value.get(code) ?? code
}

function shopLabels(codes: string[]): string {
  return codes.map((code) => shopLabel(code)).join(', ')
}

onMounted(async () => {
  const plants = await callApi(() => getPlantList(), {
    errorToast: { text: '공장 목록을 불러오지 못했습니다.' },
  })

  if (plants) {
    plantOptions.value = plants.map((plant) => ({ value: plant.code, label: plant.nameKo }))
    plantLabelMap.value = new Map(plants.map((plant) => [plant.code, plant.nameKo]))
  }
})

const columns: AppTableColumn<UserRow>[] = [
  { id: 'empNo', accessorKey: 'empNo', header: '사번', width: 100 },
  { id: 'name', accessorKey: 'name', header: '사용자명', width: 100 },
  { id: 'plantCode', accessorKey: 'plantCode', header: '공장', width: 200 },
  { id: 'roleCode', accessorKey: 'roleCode', header: '역할', width: 120 },
  {
    id: 'manageShop',
    accessorKey: 'manageShop',
    header: '메인라인(권한)',
    width: 200,
    enableSorting: false,
  },
  { id: 'email', accessorKey: 'email', header: '이메일', width: 180 },
  {
    id: 'isReportRecipient',
    accessorKey: 'isReportRecipient',
    header: '리포트수신여부',
    width: 110,
    enableSorting: false,
  },
  {
    id: 'isAccountLocked',
    accessorKey: 'isAccountLocked',
    header: '계정잠금',
    width: 90,
    enableSorting: false,
  },
  { accessorKey: 'lastPasswordChangeAt', header: 'PW변경일시', width: 150 },
  { accessorKey: 'lastLoginAt', header: '최종로그인일시', width: 150 },
]

function splitManageShop(value?: string): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean)
}

function mapResponseToRow(item: UserResponse): UserRow {
  return {
    id: item.id ?? 0,
    empNo: item.empNo ?? '',
    name: item.name ?? '',
    roleCode: item.roleCode ?? '',
    plantCode: item.plantCode ?? '',
    manageShop: splitManageShop(item.manageShop),
    email: item.email ?? '',
    isReportRecipient: item.isReportRecipient ?? false,
    isAccountLocked: item.isAccountLocked ?? false,
    lastPasswordChangeAt: formatDateTime(item.lastPasswordChangeAt),
    lastLoginAt: formatDateTime(item.lastLoginAt),
    companyCd: item.companyCd ?? '',
    language: item.language ?? '',
  }
}

const { rows, total, loading, error, page, pageSize, sort, refresh } = useAppTableData<UserRow>(
  async ({ page, pageSize, sort }) => {
    const result = await callApi(
      () =>
        getUserList({
          page: page - 1,
          size: pageSize,
          sort,
          empNo: props.appliedFilters.empNo || undefined,
          name: props.appliedFilters.name || undefined,
          roleCode: props.appliedFilters.roleCode || undefined,
          manageShops: toValuesParam(props.appliedFilters.manageShops),
        }),
      { errorToast: { text: '사용자 목록을 불러오지 못했습니다.' } },
    )
    if (!result) return
    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
)

const { hasCheckedRows, updateField, addRow, deleteCheckedRows, saveCheckedRows, hasFieldError } =
  useAppTableEditing<UserRow>({
    tableRef,
    rows,
    total,
    refresh,
    createRow: () => ({
      empNo: '',
      name: '',
      roleCode: '',
      plantCode: '',
      manageShop: [],
      email: '',
      isReportRecipient: false,
      isAccountLocked: false,
      lastPasswordChangeAt: '',
      lastLoginAt: '',
      companyCd: '',
      language: '',
    }),
  })

function toUserRequest(row: UserRow): UserRequest {
  return {
    empNo: row.empNo.trim(),
    name: row.name.trim(),
    companyCd: optionalText(row.companyCd),
    roleCode: optionalText(row.roleCode),
    plantCode: optionalText(row.plantCode),
    email: optionalText(row.email),
    language: optionalText(row.language),
    isReportRecipient: row.isReportRecipient,
    manageShop: row.manageShop.length ? row.manageShop.join(',') : undefined,
  }
}

async function handleDelete(): Promise<void> {
  await deleteCheckedRows({ request: (ids) => deleteUsers(ids) })
}

async function handleSave(): Promise<void> {
  await saveCheckedRows({
    requiredFields: ['empNo', 'name'],
    toPayload: toUserRequest,
    create: (payload) => createUser(payload),
    update: (id, payload) => updateUser(id, payload),
  })
}
</script>

<style scoped lang="scss">
.users-table {
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;

  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    min-width: 0;
  }

  &__button-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__action-button.app-button--sm {
    padding-inline: 8px;
  }
}
</style>
