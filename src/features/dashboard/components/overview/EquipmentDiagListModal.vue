<template>
  <AppModal
    :model-value="modelValue"
    title="설비 진단 목록"
    width="1240px"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="emit('update:modelValue', false)"
  >
    <div class="equipment-diag-list-modal">
      <AppTable
        v-model:page="page"
        v-model:page-size="pageSize"
        v-model:sort="sort"
        class="equipment-diag-list-modal__table"
        :columns="columns"
        :data="rows"
        :total="total"
        :loading="loading"
        :error="error"
        row-number-label="No"
        empty-text="설비 진단 목록이 없습니다."
      >
        <template #cell-diagTypeCode="{ row }">
          <Typography v-if="row?.original" variant="body-sm-r" color="var(--color-neutral-black)">
            {{ getDiagTypeLabel(row.original.diagTypeCode) }}
          </Typography>
        </template>

        <template #cell-status="{ row }">
          <AppChip
            v-if="row?.original"
            :variant="row.original.status"
            :label="getStatusLabel(row.original.status)"
          />
        </template>

        <template #cell-dataDetail="{ row }">
          <div v-if="row?.original" class="equipment-diag-list-modal__cell-action">
            <AppButton
              variant="line"
              size="xs"
              color="var(--color-primary-500)"
              :width="64"
              @click="goToDetail(row.original)"
            >
              상세보기
            </AppButton>
          </div>
        </template>
      </AppTable>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, onDeactivated, watch } from 'vue'
import { useRouter } from 'vue-router'

import {
  type EquipmentStatusDetailResponse,
  getEquipmentStatusDetail,
} from '@/apis/dashboard/dashboardApi'
import { AppButton, AppChip, AppModal, Typography } from '@/components/app'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { STATUS_PARAM_DIAG_TYPE } from '@/constants/diagType'
import { type HealthStatus, normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { buildRouteQuery } from '@/utils/routeQuery'

interface EquipmentDiagRow {
  id: number
  diagCode: string
  mainlineName: string
  sublineName: string
  stationName: string
  unitName: string
  equipmentName: string
  diagTypeCode: string
  status: HealthStatus
  mainlineNodeId?: number
  sublineNodeId?: number
  stationNodeId?: number
  unitNodeId?: number
  equipmentId?: number
}

const props = defineProps<{
  modelValue: boolean
  nodeId?: number
  status?: HealthStatus
  diagTypeCode?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const router = useRouter()

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const { getLabel: getDiagTypeLabel } = useDiagDataTypeOptions()
const { localizedName, localizedNameField } = useLocalizedName()

// 행 필드명은 서버 응답 필드명에 맞춘다. 설비명만 다국어 파생값이라 sortField로 서버 정렬 필드를 지정한다.
const columns = computed<AppTableColumn<EquipmentDiagRow>[]>(() => [
  { accessorKey: 'diagCode', header: '진단코드', width: 160 },
  { accessorKey: 'mainlineName', header: '메인라인', width: 110 },
  { accessorKey: 'sublineName', header: '설비', width: 120 },
  { accessorKey: 'stationName', header: '호기', width: 120 },
  { accessorKey: 'unitName', header: '유닛', width: 100 },
  {
    accessorKey: 'equipmentName',
    header: '설비명',
    width: 200,
    sortField: localizedNameField('equipmentName'),
  },
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 110 },
  { id: 'status', accessorKey: 'status', header: '알람레벨', width: 90 },
  { id: 'dataDetail', header: '데이터 조회', width: 104, enableSorting: false },
])

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<EquipmentDiagRow>(
    async ({ page, pageSize, sort }) => {
      const result = await callApi(
        () =>
          getEquipmentStatusDetail({
            nodeId: props.nodeId,
            status: props.status,
            diagTypeCode: props.diagTypeCode,
            page: page - 1,
            size: pageSize,
            sort,
          }),
        { errorToast: { text: '설비 진단 목록을 불러오지 못했습니다.' } },
      )

      if (!result) {
        return undefined
      }

      return { data: result.data.map(toDiagRow), total: result.total }
    },
    { immediate: false, refreshOnSearch: false },
  )

function toDiagRow(item: EquipmentStatusDetailResponse): EquipmentDiagRow {
  return {
    id: item.equipmentDiagId ?? item.equipmentId ?? 0,
    diagCode: item.diagCode ?? '',
    mainlineName: item.mainlineName ?? '',
    sublineName: item.sublineName ?? '',
    stationName: item.stationName ?? '',
    unitName: item.unitName ?? '',
    equipmentName: localizedName({ nameKo: item.equipmentNameKo, nameEn: item.equipmentNameEn }),
    diagTypeCode: item.diagTypeCode ?? '',
    status: normalizeHealthStatus(item.status),
    mainlineNodeId: item.mainlineNodeId,
    sublineNodeId: item.sublineNodeId,
    stationNodeId: item.stationNodeId,
    unitNodeId: item.unitNodeId,
    equipmentId: item.equipmentId,
  }
}

// 진단타입에 맞는 데이터 조회 화면으로 이동하고 선택한 행의 필터를 전달한다.
async function goToDetail(row: EquipmentDiagRow): Promise<void> {
  const query = buildRouteQuery({
    mainLine: row.mainlineNodeId,
    subLine: row.sublineNodeId,
    station: row.stationNodeId,
    unit: row.unitNodeId,
    equipmentId: row.equipmentId,
    diagnosisType: row.diagTypeCode,
  })

  emit('update:modelValue', false)
  const name =
    row.diagTypeCode === STATUS_PARAM_DIAG_TYPE ? 'equipment-status-data' : 'equipment-data'
  await router.push({ name, query })
}

// KeepAlive로 보관될 때 열린 모달 상태가 다음 방문까지 남지 않도록 닫는다.
onDeactivated(() => {
  emit('update:modelValue', false)
})

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      refresh()
    }
  },
)
</script>

<style scoped lang="scss">
.equipment-diag-list-modal {
  display: flex;
  flex-direction: column;
  height: 420px;

  &__table {
    flex: 1 1 auto;
    min-height: 0;
  }

  &__cell-action {
    display: flex;
    justify-content: center;
  }
}
</style>
