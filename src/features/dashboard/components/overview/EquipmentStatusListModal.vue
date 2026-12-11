<template>
  <AppModal
    :model-value="modelValue"
    title="유닛 현황"
    width="1240px"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="emit('update:modelValue', false)"
  >
    <div class="equipment-status-list-modal">
      <AppTabs v-model="activeSourceType" :items="sourceTypeTabs">
        <template #EQUIPMENT>
          <AppTable
            v-model:page="page"
            v-model:page-size="pageSize"
            v-model:sort="sort"
            class="equipment-status-list-modal__table"
            :columns="columns"
            :data="rows"
            :total="total"
            :loading="loading"
            :error="error"
            row-number-label="No"
            empty-text="유닛 목록이 없습니다."
          >
            <template #cell-diagTypeCode="{ row }">
              {{ row?.original?.diagTypeCode ? getDiagTypeLabel(row.original.diagTypeCode) : '' }}
            </template>
            <template #cell-status="{ row }">
              <AppChip
                v-if="row?.original"
                :variant="row.original.status"
                :label="getStatusLabel(row.original.status)"
              />
            </template>
          </AppTable>
        </template>

        <template #PLC_BACKUP>
          <AppTable
            v-model:page="page"
            v-model:page-size="pageSize"
            v-model:sort="sort"
            class="equipment-status-list-modal__table"
            :columns="columns"
            :data="rows"
            :total="total"
            :loading="loading"
            :error="error"
            row-number-label="No"
            empty-text="PLC 백업 목록이 없습니다."
          >
            <template #cell-diagTypeCode="{ row }">
              {{ row?.original?.diagTypeCode ? getDiagTypeLabel(row.original.diagTypeCode) : '' }}
            </template>
            <template #cell-status="{ row }">
              <AppChip
                v-if="row?.original"
                :variant="row.original.status"
                :label="getStatusLabel(row.original.status)"
              />
            </template>
          </AppTable>
        </template>
      </AppTabs>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import {
  type EquipmentStatusDetailResponse,
  getEquipmentStatusDetail,
} from '@/apis/dashboard/dashboardApi'
import { AppChip, AppModal, AppTabs } from '@/components/app'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { type HealthStatus, normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'

interface EquipmentStatusRow {
  id: number
  equipmentCode: string
  equipmentName: string
  mainlineName: string
  sublineName: string
  stationName: string
  unitName: string
  // 같은 호기·설비가 진단타입(상태 파라미터·진동·예지보전 등)별로 한 줄씩 나오므로 구분용으로 보여준다.
  diagTypeCode: string
  status: HealthStatus
}

const props = defineProps<{
  modelValue: boolean
  nodeId?: number
  status?: HealthStatus
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
// 진단타입 코드 → 이름 (예: STP → 설비 상태 파라미터)
const { getLabel: getDiagTypeLabel } = useDiagDataTypeOptions()
const activeSourceType = ref('EQUIPMENT')
const sourceTypeTabs = [
  { label: '유닛', name: 'EQUIPMENT' },
  { label: 'PLC 백업', name: 'PLC_BACKUP' },
]

const columns: AppTableColumn<EquipmentStatusRow>[] = [
  { accessorKey: 'mainlineName', header: '메인라인', width: 110 },
  { accessorKey: 'sublineName', header: '설비', width: 120 },
  { accessorKey: 'stationName', header: '호기', width: 120 },
  { accessorKey: 'unitName', header: '유닛', width: 100 },
  { accessorKey: 'equipmentCode', header: 'ERP 설비코드', width: 120 },
  { accessorKey: 'equipmentName', header: '설비명', width: 180 },
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 150, enableSorting: false },
  { id: 'status', accessorKey: 'status', header: '상태', width: 90 },
]

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<EquipmentStatusRow>(
    async ({ page, pageSize, sort }) => {
      const params = {
        nodeId: props.nodeId,
        status: props.status,
        page: page - 1,
        size: pageSize,
        sort,
      }
      const result = await callApi(
        () =>
          activeSourceType.value === 'EQUIPMENT'
            ? // 화면의 노드(메인라인·서브라인) 기준으로 거른다. 종합현황은 nodeId가 없어 전체.
              getEquipmentStatusDetail(params)
            : getEquipmentStatusDetail({ ...params, diagTypeCode: 'PLC Backup' }),
        { errorToast: { text: '유닛 현황을 불러오지 못했습니다.' } },
      )

      if (!result) return undefined

      return { data: result.data.map(toEquipmentStatusRow), total: result.total }
    },
    { immediate: false, refreshOnSearch: false },
  )

function toEquipmentStatusRow(item: EquipmentStatusDetailResponse): EquipmentStatusRow {
  return {
    id: item.equipmentDiagId ?? item.equipmentId ?? 0,
    equipmentCode: item.equipmentCode ?? '',
    equipmentName: item.equipmentNameKo ?? item.equipmentNameEn ?? '',
    mainlineName: item.mainlineName ?? '',
    sublineName: item.sublineName ?? '',
    stationName: item.stationName ?? '',
    unitName: item.unitName ?? '',
    diagTypeCode: item.diagTypeCode ?? '',
    status: normalizeHealthStatus(item.status),
  }
}

watch(
  () => props.modelValue,
  async (open) => {
    if (open) {
      await refresh()
    }
  },
)

watch(activeSourceType, async () => {
  if (props.modelValue) {
    await refresh()
  }
})
</script>

<style scoped lang="scss">
.equipment-status-list-modal {
  display: flex;
  flex-direction: column;
  height: 420px;

  :deep(.el-tabs__content) {
    padding-top: 16px;
  }

  &__table {
    flex: 1 1 auto;
    min-height: 0;
  }
}
</style>
