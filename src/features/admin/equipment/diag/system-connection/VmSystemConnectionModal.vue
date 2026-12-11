<template>
  <!-- TODO: 미완 — VM 진단타입 전용 시스템 트리 선택 모달. 실데이터 연동 필요. -->
  <AppModal
    :model-value="modelValue"
    title="시스템연결 설정"
    width="486px"
    :confirm-disabled="!selectedSystemId"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="handleConfirm"
    @closed="resetModal"
  >
    <div class="vm-system-connection-modal">
      <label class="vm-system-connection-modal__filter">
        <span class="vm-system-connection-modal__filter-label">시스템연결 목록</span>
        <AppInput v-model="searchKeyword" size="sm" full-width placeholder="검색 및 선택">
          <template #suffix>
            <Icon name="search" :size="16" color="var(--color-neutral-gray-500)" />
          </template>
        </AppInput>
      </label>

      <DataTable
        class="vm-system-connection-modal__table"
        :columns="vmSystemColumns"
        :data="visibleVmSystems"
        :total="visibleVmSystems.length"
        :loading="loading"
        :page="1"
        :page-size="visibleVmSystems.length || 1"
        :selected-row-ids="selectedSystemId ? [selectedSystemId] : []"
        :get-row-id="(row) => row.id"
        row-clickable
        hide-footer
        fit-width
        @row-click="handleVmSystemClick"
        @row-dblclick="handleVmSystemDblClick"
      >
        <template #cell-displayId="{ row }">
          <div
            class="vm-system-connection-modal__tree-cell"
            :style="{ paddingLeft: `${row.original.depth * 24}px` }"
          >
            <Icon
              v-if="row.original.expandable"
              class="vm-system-connection-modal__toggle-icon"
              :name="isVmSystemExpanded(row.original.id) ? 'expand_more' : 'chevron_right'"
              :size="16"
              color="var(--color-neutral-gray-700)"
              @click.stop="toggleVmSystem(row.original.id)"
            />
            <span v-else class="vm-system-connection-modal__spacer" />
            <span>{{ row.original.displayId }}</span>
          </div>
        </template>
      </DataTable>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { watch } from 'vue'

import { AppInput, AppModal, Icon } from '@/components/app'
import { DataTable, type DataTableColumn } from '@/components/data-table'

import {
  useVmSystemConnectionTree,
  type VmSystemItem,
  type VmSystemSelection,
} from './useVmSystemConnectionTree'

const props = defineProps<{
  modelValue: boolean
  selectedInterfaceName?: string
  selectedInterfaceId?: number
  selectedReferenceId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  select: [system: VmSystemSelection]
  closed: []
}>()

const {
  searchKeyword,
  selectedSystemId,
  visibleVmSystems,
  loading,
  openTree,
  resetTree,
  handleRowClick,
  handleRowDblClick,
  confirmSelection,
  toggleVmSystem,
  isVmSystemExpanded,
} = useVmSystemConnectionTree()

const vmSystemColumns: DataTableColumn<VmSystemItem>[] = [
  {
    id: 'displayId',
    accessorKey: 'displayId',
    header: '아이디',
    width: 128,
    enableSorting: false,
    getCellColSpan: ({ row }) => (row.depth > 0 ? 4 : 1),
  },
  {
    accessorKey: 'name',
    header: '명칭',
    width: 116,
    enableSorting: false,
    getCellColSpan: ({ row }) => (row.depth > 0 ? 0 : 1),
  },
  {
    accessorKey: 'connection',
    header: '접속',
    width: 112,
    enableSorting: false,
    getCellColSpan: ({ row }) => (row.depth > 0 ? 0 : 1),
  },
  {
    accessorKey: 'address',
    header: '주소',
    enableSorting: false,
    getCellColSpan: ({ row }) => (row.depth > 0 ? 0 : 1),
  },
]

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (!isOpen) {
      return
    }

    await openTree({
      selectedInterfaceId: props.selectedInterfaceId,
      selectedInterfaceName: props.selectedInterfaceName,
      selectedReferenceId: props.selectedReferenceId,
    })
  },
)

async function handleVmSystemClick(row: VmSystemItem): Promise<void> {
  await handleRowClick(row)
}

async function handleVmSystemDblClick(row: VmSystemItem): Promise<void> {
  const selection = await handleRowDblClick(row)
  if (selection) {
    selectAndClose(selection)
  }
}

function resetModal(): void {
  resetTree()
  emit('closed')
}

function handleConfirm(): void {
  const selection = confirmSelection()
  if (selection) selectAndClose(selection)
}

function selectAndClose(selection: VmSystemSelection): void {
  emit('select', selection)
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.vm-system-connection-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 420px;

  &__filter {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
  }

  &__filter-label {
    flex: none;
    min-width: 68px;
    color: var(--color-neutral-gray-700);
    @include typography('label-md-m');
  }

  &__table {
    flex: 0 0 400px;
    height: 352px;
    max-height: 400px;
    min-height: 0;

    :deep(.data-table__tr .data-table__td:last-child),
    :deep(.data-table__th:last-child) {
      border-right: 0;
    }
  }

  &__tree-cell {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    overflow: hidden;
    color: var(--color-neutral-black);
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 16px;
    @include typography('label-md-r');
  }

  &__toggle-icon {
    flex: none;
    cursor: pointer;
  }

  &__spacer {
    display: inline-block;
    width: 16px;
    flex: none;
  }
}
</style>
