<template>
  <ContentSection title="통지/오더 이력 목록" class="noti-order-panel">
    <template #header-right>
      <AppButton class="noti-order-panel__action-button" size="sm" variant="ghost">
        <span class="noti-order-panel__button-content">
          엑셀 다운로드
          <Icon name="download" :size="16" color="currentColor" />
        </span>
      </AppButton>
    </template>

    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      :error="error"
      :get-row-id="(row) => row.id"
      empty-text="통지/오더 이력 목록이 없습니다."
    >
      <template #cell-diagTypeCode="{ row }">
        {{ getDiagDataTypeLabel(row.original.diagTypeCode) }}
      </template>
      <template #cell-requestedAt="{ row }">
        {{ formatDate(row.original.requestedAt) }}
      </template>
      <template #cell-phase="{ row }">
        {{ getPhaseLabel(row.original.phase) }}
      </template>
      <template #cell-orderStatus="{ row }">
        {{ getOrderStatusLabel(row.original.orderStatus) }}
      </template>
      <template #cell-hasDiagReport>
        <Typography variant="label-md-r" color="var(--color-primary-500)" link>
          상세보기
        </Typography>
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { type ErpNotiResponse, getErpNotiList } from '@/apis/erpNotis/erpNotiApi'
import { AppButton, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { callApi } from '@/utils/api/callApi'
import { formatDate } from '@/utils/date'

import type { MultiDataSelection } from '../types'

/**
 * 체크한 데이터들의 통지/오더 이력.
 * 통지는 설비·진단타입 단위라 체크한 항목의 설비/진단타입을 모두 합쳐 조회한다.
 */
const props = defineProps<{
  selections: MultiDataSelection[]
}>()

interface NotiOrderRow {
  id: number
  diagTypeCode: string
  equipmentName: string
  sensorName: string
  notiNumber: string
  requestedAt?: string
  phase: string
  orderStatus: string
  hasDiagReport: boolean
}

const columns: AppTableColumn<NotiOrderRow>[] = [
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 120 },
  { accessorKey: 'equipmentName', header: '설비명', width: 140 },
  { accessorKey: 'sensorName', header: '데이터', width: 140 },
  { accessorKey: 'notiNumber', header: '통지번호', width: 110 },
  { accessorKey: 'requestedAt', header: '통지일', width: 110 },
  { accessorKey: 'phase', header: '통지상태', width: 100 },
  { accessorKey: 'orderStatus', header: '오더상태', width: 100 },
  { accessorKey: 'hasDiagReport', header: '진단리포트', width: 110 },
]

const { localizedName } = useLocalizedName()
const { getLabel: getDiagDataTypeLabel } = useDiagDataTypeOptions()
const { getLabel: getPhaseLabel } = useCodeOptions('PM_PHASE')
const { getLabel: getOrderStatusLabel } = useCodeOptions('PM_ORDER_TYPE')

// 같은 설비/진단타입을 여러 번 체크해도 조회 조건은 한 번씩만 넘긴다.
const equipmentIds = computed(() => [
  ...new Set(props.selections.map((selection) => selection.equipmentId)),
])
const diagTypeCodes = computed(() => [
  ...new Set(props.selections.map((selection) => selection.diagTypeCode)),
])

const { rows, total, loading, error, page, pageSize, sort } = useAppTableData<NotiOrderRow>(
  async ({ page: currentPage, pageSize: currentPageSize, sort }) => {
    if (equipmentIds.value.length === 0) return { data: [], total: 0 }

    const result = await callApi(
      () =>
        getErpNotiList({
          page: currentPage - 1,
          size: currentPageSize,
          sort,
          equipmentIds: equipmentIds.value,
          diagTypeCodes: diagTypeCodes.value,
        }),
      { errorToast: { text: '통지/오더 이력을 불러오지 못했습니다.' } },
    )
    if (!result) return

    return { data: result.data.map(mapResponseToRow), total: result.total }
  },
  {
    // 체크가 바뀔 때만 다시 조회한다. (조회 버튼은 체크를 비우므로 여기로 이어진다)
    refreshDeps: () => [equipmentIds.value.join(','), diagTypeCodes.value.join(',')],
    refreshOnSearch: false,
    initialPageSize: 20,
  },
)

function mapResponseToRow(item: ErpNotiResponse): NotiOrderRow {
  return {
    id: item.id ?? 0,
    diagTypeCode: item.diagTypeCode ?? '',
    equipmentName: item.equipmentName ?? '',
    sensorName: localizedName({ nameKo: item.sensorNameKo, nameEn: item.sensorNameEn }),
    notiNumber: item.notiNumber ?? '',
    requestedAt: item.requestedAt,
    phase: item.phase ?? '',
    orderStatus: item.orderStatus ?? '',
    hasDiagReport: item.hasDiagReport ?? false,
  }
}
</script>

<style scoped lang="scss">
.noti-order-panel {
  flex: 1 1 0;
  min-width: 0;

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
