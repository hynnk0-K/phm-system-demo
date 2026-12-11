<template>
  <ContentSurface class="system-connection-table">
    <AppTabs
      v-model="activeTab"
      :items="tabItems"
      variant="boxed"
      class="system-connection-table__tabs"
    >
      <template v-for="item in tabItems" #[item.name] :key="item.name">
        <ContentSection class="system-connection-table__section">
          <template #header>
            <div class="system-connection-table__header">
              <div class="system-connection-table__header-left">
                <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)">
                  연결 목록
                </Typography>
              </div>

              <div class="system-connection-table__actions">
                <AppButton
                  class="system-connection-table__action-button"
                  size="sm"
                  variant="ghost"
                  @click="openAddSettings"
                >
                  <span class="system-connection-table__button-content">
                    추가
                    <Icon name="add" :size="16" color="currentColor" />
                  </span>
                </AppButton>
                <AppButton
                  class="system-connection-table__action-button"
                  size="sm"
                  variant="ghost"
                  :disabled="!hasCheckedRows"
                  @click="handleDelete"
                >
                  <span class="system-connection-table__button-content">
                    삭제
                    <Icon name="delete" :size="16" color="currentColor" />
                  </span>
                </AppButton>
              </div>
            </div>
          </template>

          <AppTable
            v-model:page="page"
            v-model:page-size="pageSize"
            v-model:sort="sort"
            v-model:checked-row-ids="checkedRowIds"
            :columns="columns"
            :data="rows"
            :total="total"
            :loading="loading"
            :error="error"
            :get-row-id="(row) => row.id"
            selectable
            @row-dblclick="openEditSettings"
          >
          </AppTable>
        </ContentSection>
      </template>
    </AppTabs>

    <SystemConnectionSettingsModal
      v-model="isSettingsModalOpen"
      :connection="settingsTargetRow"
      :default-category="activeCategory"
      :category-options="categoryOptions"
      @save="saveSettings"
    />
  </ContentSurface>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  createInfoInterface,
  deleteInfoInterfaces,
  getInfoInterfaceList,
  type InfoInterfaceRequest,
  type InfoInterfaceResponse,
  updateInfoInterface,
} from '@/apis/interfaces/interfaceApi'
import { AppButton, AppTabs, Icon, Typography } from '@/components/app'
import { ContentSection, ContentSurface } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import type { DataTableRowId } from '@/components/data-table/utils'
import { callApi } from '@/utils/api/callApi'
import { optionalNumber } from '@/utils/convert'
import { formatDateTimeWithSeconds } from '@/utils/date'
import { feedback } from '@/utils/feedback'

import type {
  SystemConnectionFilters,
  SystemConnectionSettingsForm,
  SystemConnectionTabItem,
  SystemConnectionTabName,
} from '../types'
import SystemConnectionSettingsModal from './SystemConnectionSettingsModal.vue'

const props = defineProps<{
  appliedFilters: SystemConnectionFilters
}>()

const tabItems: SystemConnectionTabItem[] = [
  { label: '설비진동 모니터링', name: 'equipment-vibration', category: 'VM' },
  { label: 'PLC백업 모니터링', name: 'plc-backup', category: 'PLCM' },
]

const activeTab = ref<SystemConnectionTabName>('equipment-vibration')
const isSettingsModalOpen = ref(false)
const settingsTargetRow = ref<InfoInterfaceResponse>()
const checkedRowIds = ref<DataTableRowId[]>([])

const hasCheckedRows = computed(() => checkedRowIds.value.length > 0)

const activeCategory = computed<string>(
  () => tabItems.find((item) => item.name === activeTab.value)?.category ?? '',
)
const categoryOptions = computed(() =>
  tabItems.map((item) => ({ label: item.label, value: item.category })),
)

// 탭(구분) 전환 시 다른 목록이므로 선택 초기화
watch(activeTab, () => {
  checkedRowIds.value = []
})

const columns: AppTableColumn<InfoInterfaceResponse>[] = [
  { accessorKey: 'name', header: '시스템명' },
  { accessorKey: 'code', header: '시스템ID' },
  { accessorKey: 'typeCode', header: '시스템분류' },
  { accessorKey: 'address', header: 'IP' },
  { accessorKey: 'latestStatus', header: '연결상태' },
  {
    id: 'latestCheckedAt',
    header: '최종연결시간',
    accessorFn: (row) => formatDateTimeWithSeconds(row.latestCheckedAt),
  },
]

function toInterfaceRequest(form: SystemConnectionSettingsForm): InfoInterfaceRequest {
  return {
    category: form.category,
    code: form.systemId || undefined,
    name: form.systemName,
    accessPoint: form.databaseName || undefined,
    address: form.ip,
    portNumber: form.port,
    protocol: form.databaseProtocol,
    userId: form.databaseUserId || undefined,
    userPassword: form.databasePassword || undefined,
    typeCode: form.databaseType || undefined,
    isUse: true,
    searchSql: form.query || undefined,
    collectionInterval: optionalNumber(form.collectionCycle),
  }
}

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<InfoInterfaceResponse>(
    async ({ page, pageSize, sort }) => {
      const { systemName, systemId, systemType } = props.appliedFilters
      const result = await callApi(
        () =>
          getInfoInterfaceList({
            category: activeCategory.value,
            name: systemName || undefined,
            code: systemId || undefined,
            typeCode: systemType || undefined,
            page: page - 1,
            size: pageSize,
            sort,
          }),
        { errorToast: { text: '시스템 연결 목록을 불러오지 못했습니다.' } },
      )
      if (!result) return
      return { data: result.data, total: result.total }
    },
    { refreshDeps: () => [activeCategory.value] },
  )

function openAddSettings(): void {
  settingsTargetRow.value = undefined
  isSettingsModalOpen.value = true
}

async function handleDelete(): Promise<void> {
  const ids = checkedRowIds.value.filter((id): id is number => typeof id === 'number')
  if (!ids.length) return

  const confirmed = await feedback.confirmDelete(
    `선택한 시스템 연결 ${ids.length}건을 삭제하시겠습니까?`,
  )
  if (!confirmed) return

  const result = await callApi(
    async () => {
      await deleteInfoInterfaces(ids)
      return true
    },
    {
      successToast: { text: '삭제되었습니다.' },
      errorToast: { text: '삭제에 실패했습니다.' },
    },
  )

  if (result === undefined) return
  checkedRowIds.value = []
  await refresh()
}

function openEditSettings(row: InfoInterfaceResponse): void {
  settingsTargetRow.value = row
  isSettingsModalOpen.value = true
}

async function saveSettings(form: SystemConnectionSettingsForm): Promise<void> {
  const payload = toInterfaceRequest(form)
  const targetRow = settingsTargetRow.value
  const isEdit = targetRow != null

  const result = await callApi(
    async () => {
      if (targetRow) {
        await updateInfoInterface(targetRow.id, payload)
      } else {
        await createInfoInterface(payload)
      }
      return true
    },
    {
      successToast: { text: isEdit ? '수정되었습니다.' : '추가되었습니다.' },
      errorToast: { text: isEdit ? '수정에 실패했습니다.' : '추가에 실패했습니다.' },
    },
  )

  if (result === undefined) return
  await refresh()
}
</script>

<style scoped lang="scss">
.system-connection-table {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 16px;

  &__tabs,
  &__section {
    flex: 1 1 auto;
    min-height: 0;
  }

  &__section {
    gap: 0;
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
    min-width: 0;
    height: 32px;
    padding-bottom: 16px;
  }

  &__header-left {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  &__actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 8px;
  }

  &__button-content {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  &__action-button.app-button--sm {
    padding-inline: 8px;
  }

  &__placeholder {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }
}
</style>
