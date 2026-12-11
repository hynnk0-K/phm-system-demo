<template>
  <AppModal
    :model-value="modelValue"
    class="connection-modal-dialog"
    title="설비 조회"
    width="1360px"
    :confirm-disabled="selectedRowEquipmentNo === undefined"
    confirm-label="확인"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="confirmSelection"
    @open="handleOpen"
    @closed="handleClosed"
  >
    <div class="connection-modal">
      <section class="connection-modal__filter" aria-label="설비 검색">
        <div class="connection-modal__filter-fields">
          <AppInput
            v-model="keyword"
            label="설비명"
            size="md"
            width="200px"
            placeholder="검색"
            @keyup.enter="searchEquipments"
          />
        </div>

        <div class="connection-modal__filter-actions">
          <AppButton size="sm" tone="primary" variant="line" @click="resetSearch">초기화</AppButton>
          <AppButton size="sm" tone="primary" @click="searchEquipments">조회</AppButton>
        </div>
      </section>

      <section class="connection-modal__list" aria-label="설비 ERP 목록">
        <Typography
          class="connection-modal__list-title"
          variant="label-md-m"
          color="var(--color-neutral-gray-700)"
        >
          설비 ERP 목록
        </Typography>

        <AppTable
          v-model:page="page"
          v-model:page-size="pageSize"
          v-model:sort="sort"
          class="connection-modal__table"
          :columns="columns"
          :data="rows"
          :total="total"
          :loading="loading"
          :error="error"
          :selected-row-ids="selectedRowEquipmentNo ? [selectedRowEquipmentNo] : []"
          :get-row-id="(row) => row.facilityNo ?? ''"
          row-clickable
          empty-text="설비 ERP 목록이 없습니다."
          @row-click="selectRow"
          @row-dblclick="confirmRow"
        >
          <template #cell-dataCrudTypecd="{ row }">
            <span class="connection-modal__status">
              {{ row.original.dataCrudTypecd ? getStatusLabel(row.original.dataCrudTypecd) : '-' }}
            </span>
          </template>
        </AppTable>
      </section>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import {
  type ErpEquipmentMasterResponse,
  getErpEquipmentMasterList,
} from '@/apis/equipments/erpEquipmentApi'
import { AppButton, AppInput, AppModal, Typography } from '@/components/app'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { callApi } from '@/utils/api/callApi'
import { formatDate } from '@/utils/date'

// 백엔드 응답 키는 그대로 두고, 표시용 포맷이 필요한 필드만 문자열로 덮어쓴 행 타입
interface ErpEquipmentRow extends Omit<ErpEquipmentMasterResponse, 'acquisitionAmt'> {
  acquisitionAmt: string
  description?: string
}

export interface ErpEquipmentSelection {
  equipmentNo: string
  description: string
  acquisitionDate: string
  acquisitionAmt: string
  currencyCd: string
}

const props = defineProps<{
  modelValue: boolean
  selectedEquipmentNo?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  select: [equipment: ErpEquipmentSelection]
  closed: []
}>()

const { getLabel: getStatusLabel } = useCodeOptions('ERP_DATA_CRUD_TYPE')

const keyword = ref('')
const selectedRowEquipmentNo = ref<string>()

const columns: AppTableColumn<ErpEquipmentRow>[] = [
  { accessorKey: 'facilityNo', header: '설비번호', width: 116 },
  { accessorKey: 'facilityCategoryTypecd', header: '설비범주', width: 72 },
  { accessorKey: 'facilityName', header: '설비명', width: 192 },
  { accessorKey: 'description', header: '설비위치', width: 160 },
  { accessorKey: 'facilityClasNo', header: '클래스번호', width: 112 },
  { accessorKey: 'runStartDate', header: '가동시작일', width: 112 },
  { accessorKey: 'acquisitionDate', header: '취득일', width: 112 },
  { accessorKey: 'acquisitionAmt', header: '취득가액', width: 112 },
  { accessorKey: 'currencyCd', header: '단위', width: 76 },
  { accessorKey: 'dataCrudTypecd', header: '설비상태', width: 108 },
]

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<ErpEquipmentRow>(
    async ({ page, pageSize, sort }) => {
      const result = await callApi(
        () =>
          getErpEquipmentMasterList({
            facilityName: keyword.value.trim() || undefined,
            page: page - 1,
            size: pageSize,
            sort,
          }),
        {
          errorToast: { text: '설비 ERP 목록을 불러오지 못했습니다.' },
        },
      )

      if (!result) return undefined

      return {
        data: result.data.map((item) => ({
          ...item,
          runStartDate: formatDate(item.runStartDate),
          acquisitionDate: formatDate(item.acquisitionDate),
          acquisitionAmt: item.acquisitionAmt != null ? item.acquisitionAmt.toLocaleString() : '',
        })),
        total: result.total,
      }
    },
    { immediate: false, refreshOnSearch: false },
  )

async function handleOpen(): Promise<void> {
  keyword.value = ''
  selectedRowEquipmentNo.value = props.selectedEquipmentNo
  await refresh()
}

function handleClosed(): void {
  keyword.value = ''
  selectedRowEquipmentNo.value = undefined
  emit('closed')
}

async function searchEquipments(): Promise<void> {
  selectedRowEquipmentNo.value = undefined
  await refresh()
}

async function resetSearch(): Promise<void> {
  keyword.value = ''
  selectedRowEquipmentNo.value = undefined
  await refresh()
}

function selectRow(row: ErpEquipmentRow): void {
  selectedRowEquipmentNo.value = row.facilityNo
}

function confirmRow(row: ErpEquipmentRow): void {
  selectedRowEquipmentNo.value = row.facilityNo
  confirmSelection()
}

function confirmSelection(): void {
  if (!selectedRowEquipmentNo.value) return

  const selectedRow = rows.value.find((row) => row.facilityNo === selectedRowEquipmentNo.value)
  if (!selectedRow) return

  emit('select', {
    equipmentNo: selectedRow.facilityNo ?? '',
    description: selectedRow.description ?? '',
    acquisitionDate: selectedRow.acquisitionDate ?? '',
    acquisitionAmt: selectedRow.acquisitionAmt,
    currencyCd: selectedRow.currencyCd ?? '',
  })
  emit('update:modelValue', false)
}
</script>

<style scoped lang="scss">
.connection-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-height: 400px;

  &__filter {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 64px;
    padding: 16px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    background: var(--color-neutral-white);
  }

  &__filter-fields {
    display: flex;
    align-items: center;
    gap: 36px;
    min-width: 0;
  }

  &__filter-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex: 1 1 auto;
    min-height: 0;
  }

  &__list-title {
    display: flex;
    flex: none;
    align-items: center;
    height: 32px;
  }

  &__table {
    height: 220px;
    min-height: 220px;
  }

  &__status {
    display: inline-flex;
    align-items: center;
    min-height: 18px;
  }
}
</style>
