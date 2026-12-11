<template>
  <ContentSection title="통지/오더 이력 목록" class="equipment-order-history-list-panel">
    <template #header-right>
      <AppButton
        class="equipment-order-history-list-panel__action-button"
        size="sm"
        variant="ghost"
        @click="handleExportExcel"
      >
        <span class="equipment-order-history-list-panel__button-content">
          엑셀 다운로드
          <Icon name="download" :size="16" color="currentColor" />
        </span>
      </AppButton>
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
      empty-text="통지/오더 이력이 없습니다."
    >
      <template #cell-reqStatus="{ row }">
        {{ getReqStatusLabel(row.original.reqStatus) }}
      </template>
      <template #cell-notiType="{ row }">
        {{ getNotiTypeLabel(row.original.notiType) }}
      </template>
      <template #cell-notiCategory="{ row }">
        {{ getNotiCategoryLabel(row.original.notiCategory) }}
      </template>
      <template #cell-requestedAt="{ row }">
        {{ formatDate(row.original.requestedAt) }}
      </template>
      <template #cell-priority="{ row }">
        {{ formatPriority(row.original.priority) }}
      </template>
      <template #cell-workType="{ row }">
        {{ getWorkTypeLabel(row.original.workType) }}
      </template>
      <template #cell-alarmLevel="{ row }">
        <AppChip
          :variant="row.original.alarmLevel"
          :label="getStatusLabel(row.original.alarmLevel)"
        />
      </template>
      <template #cell-accumulatedMinutes="{ row }">
        {{ formatElapsedMinutes(row.original.accumulatedMinutes) }}
      </template>
      <template #cell-phase="{ row }">
        <Typography
          variant="label-md-r"
          color="var(--color-neutral-black)"
          link
          @click="openNotiDetailModal(row.original)"
        >
          {{ getPhaseLabel(row.original.phase) }}
        </Typography>
      </template>
      <template #cell-orderStatus="{ row }">
        <Typography
          variant="label-md-r"
          color="var(--color-neutral-black)"
          link
          @click="openOrderDetailModal(row.original)"
        >
          {{ getOrderStatusLabel(row.original.orderStatus) }}
        </Typography>
      </template>
      <template #cell-isFile="{ row }">
        <AppButton
          v-if="row?.original?.isFile"
          size="sm"
          variant="line"
          tone="primary"
          @click="openAttachmentFileModal(row.original)"
        >
          상세보기
        </AppButton>
        <span v-else />
      </template>
      <template #cell-verdictCode="{ row }">
        <AppButton
          v-if="canJudge(row.original)"
          size="sm"
          variant="line"
          tone="primary"
          @click="openJudgementModal(row.original)"
        >
          판단
        </AppButton>
        <span v-else>{{ getJudgeLabel(row.original.verdictCode) }}</span>
      </template>
      <template #cell-hasDiagReport="{ row }">
        <Typography
          v-if="row.original.diagReportName"
          variant="label-md-r"
          color="var(--color-primary-500)"
          link
        >
          {{ row.original.diagReportName }}
        </Typography>
        <span v-else />
      </template>
    </AppTable>

    <OrderJudgementModal v-model="judgementModalOpen" :order="selectedOrder" @submitted="refresh" />
    <AttachmentFileDetailModal
      v-model="attachmentFileModalOpen"
      :noti-id="selectedAttachmentNotiId"
    />
    <NotiDetailModal
      v-model="notiDetailModalOpen"
      :noti-number="selectedNotiNumber"
      :alarm-issued-at="selectedNotiAlarmIssuedAt"
    />
    <OrderDetailModal v-model="orderDetailModalOpen" :order-no="selectedOrderNo" />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import {
  type ErpNotiExcelExportParams,
  type ErpNotiResponse,
  exportErpNotiExcel,
  getErpNotiList,
} from '@/apis/erpNotis/erpNotiApi'
import { AppButton, AppChip, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import type { DataTableRowId } from '@/components/data-table/utils'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { toFilterIds, toFilterValues } from '@/utils/convert'
import { formatDate, formatElapsedMinutes, toUtcIsoDateTime } from '@/utils/date'
import { buildExcelFileName } from '@/utils/excelExport'
import { saveBlob } from '@/utils/file'

import type { EquipmentOrderHistoryFilterKey, EquipmentOrderHistoryRow } from '../types'
import AttachmentFileDetailModal from './AttachmentFileDetailModal.vue'
import NotiDetailModal from './NotiDetailModal.vue'
import OrderDetailModal from './OrderDetailModal.vue'
import OrderJudgementModal from './OrderJudgementModal.vue'

const props = defineProps<{
  appliedFilters: Record<EquipmentOrderHistoryFilterKey, string>
}>()

const columns: AppTableColumn<EquipmentOrderHistoryRow>[] = [
  { accessorKey: 'reqStatus', header: '상태', width: 76 },
  { accessorKey: 'notiType', header: '통지유형', width: 76 },
  { accessorKey: 'notiCategory', header: '통지범주', width: 76 },
  { accessorKey: 'notiNumber', header: '통지번호', width: 76 },
  { accessorKey: 'notiText', header: '통지내역', width: 76 },
  { accessorKey: 'requestedAt', header: '통지일', width: 76 },
  { accessorKey: 'requesterEmpNo', header: '요청자', width: 76 },
  { accessorKey: 'priority', header: '우선순위', width: 76 },
  { accessorKey: 'functionLocation', header: '기능위치', width: 76 },
  { accessorKey: 'workCenterName', header: '작업장', width: 76 },
  { accessorKey: 'plantName', header: '계획플랜트', width: 76 },
  { accessorKey: 'maintenanceType', header: '보수유형', width: 76 },
  { accessorKey: 'workType', header: '작업유형', width: 76 },
  { accessorKey: 'alarmCount', header: '알람건수', width: 76 },
  { accessorKey: 'alarmLevel', header: '알람상태', width: 76 },
  { accessorKey: 'accumulatedMinutes', header: '누적시간', width: 76 },
  { accessorKey: 'phase', header: '통지상태', width: 76 },
  { accessorKey: 'orderStatus', header: '오더상태', width: 76 },
  { accessorKey: 'isFile', header: '첨부파일', width: 76 },
  { accessorKey: 'verdictCode', header: '알람판별', width: 76 },
  { accessorKey: 'hasDiagReport', header: '진단리포트', width: 76 },
]

// 컬럼 라벨 변환 (필드키 → 공통코드)
const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS') // 알람상태(alarmLevel)
const { getLabel: getReqStatusLabel } = useCodeOptions('IF_RESULT') // 상태(reqStatus)
const { getLabel: getNotiTypeLabel } = useCodeOptions('PM_NOTI_TYPE') // 통지유형(notiType)
const { getLabel: getNotiCategoryLabel } = useCodeOptions('NOTIFICATION_CATEGORY') // 통지범주(notiCategory)
const { getLabel: getPhaseLabel } = useCodeOptions('PM_PHASE') // 통지상태(phase)
const { getLabel: getOrderStatusLabel } = useCodeOptions('PM_ORDER_TYPE') // 오더상태(orderStatus)
const { getLabel: getJudgeLabel } = useCodeOptions('VERDICT') // 알람판별(verdictCode)
const { getLabel: getPriorityLabel } = useCodeOptions('NOTIFICATION_PRIORITY') // 우선순위(priority)
const { getLabel: getDiagDataTypeLabel } = useDiagDataTypeOptions() // 파일명용 진단/데이터타입 라벨
const { getLabel: getWorkTypeLabel } = useCodeOptions('WORK_TYPE') // 작업유형(workType)

const checkedRowIds = ref<DataTableRowId[]>([])
const judgementModalOpen = ref(false)
const attachmentFileModalOpen = ref(false)
const notiDetailModalOpen = ref(false)
const orderDetailModalOpen = ref(false)
const selectedOrder = ref<EquipmentOrderHistoryRow>()
const selectedAttachmentNotiId = ref<number>()
const selectedNotiNumber = ref<string>()
const selectedNotiAlarmIssuedAt = ref<string>()
const selectedOrderNo = ref<string>()

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<EquipmentOrderHistoryRow>(
    async ({ page: currentPage, pageSize: currentPageSize, sort }) => {
      const result = await callApi(
        () =>
          getErpNotiList({
            page: currentPage - 1,
            size: currentPageSize,
            sort,
            ...buildErpNotiFilterParams(props.appliedFilters),
          }),
        { errorToast: { text: '통지/오더 이력을 불러오지 못했습니다.' } },
      )
      if (!result) return

      return { data: result.data.map(mapResponseToRow), total: result.total }
    },
  )

// 목록 조회·엑셀 내보내기가 공유하는 필터 파라미터 (페이징/정렬 제외)
function buildErpNotiFilterParams(
  f: Record<EquipmentOrderHistoryFilterKey, string>,
): ErpNotiExcelExportParams {
  return {
    shopIds: toFilterIds(f.shop),
    mainlineIds: toFilterIds(f.mainLine),
    subLineIds: toFilterIds(f.subLine),
    stationIds: toFilterIds(f.station),
    equipmentIds: toFilterIds(f.equipmentId),
    diagTypeCodes: toFilterValues(f.diagnosisType),
    dataTypeCodes: toFilterValues(f.dataType),
    alarmLevels: toFilterValues(f.alarmStatus),
    notiTypes: toFilterValues(f.notificationType),
    notiCategories: toFilterValues(f.notificationCategory),
    phases: toFilterValues(f.notificationStatus),
    orderStatuses: toFilterValues(f.orderStatus),
    // TODO: 단계내역(stepHistory) — 대응 API 파라미터(key) 미정. 백엔드 확정 시 연동
    fromDate: toUtcIsoDateTime(f.notificationDateStart),
    toDate: toUtcIsoDateTime(f.notificationDateEnd),
  }
}

// 엑셀 내보내기 — 현재 필터 그대로 서버 export 호출 후, 공통 필터 기반 파일명으로 저장
async function handleExportExcel(): Promise<void> {
  const blob = await callApi(
    () => exportErpNotiExcel(buildErpNotiFilterParams(props.appliedFilters)),
    {
      errorToast: { text: '엑셀 다운로드에 실패했습니다.' },
    },
  )
  if (!blob) return

  const f = props.appliedFilters
  const fileName = buildExcelFileName(
    '통지오더 이력',
    {
      periodStart: f.notificationDateStart,
      periodEnd: f.notificationDateEnd,
      diagnosisType: f.diagnosisType,
      dataType: f.dataType,
      alarmStatus: f.alarmStatus,
    },
    { diagDataType: getDiagDataTypeLabel, healthStatus: getStatusLabel },
  )
  saveBlob(blob, fileName)
}

function mapResponseToRow(item: ErpNotiResponse): EquipmentOrderHistoryRow {
  return {
    id: item.id ?? 0,
    alarmId: item.alarmId,
    alarmIssuedAt: item.alarmIssuedAt,
    reqStatus: item.reqStatus ?? '',
    notiType: item.notiType ?? '',
    notiCategory: item.notiCategory ?? '',
    notiNumber: item.notiNumber ?? '',
    orderNumber: item.orderNumber ?? '',
    notiText: item.notiText ?? '',
    requestedAt: item.requestedAt,
    requesterEmpNo: item.requesterEmpNo ?? '',
    priority: item.priority ?? '',
    functionLocation: item.functionLocation ?? '',
    workCenterName: item.workCenterName ?? '',
    plantName: item.plantName ?? '',
    maintenanceType: item.maintenanceType ?? '',
    alarmCount: item.alarmCount ?? 0,
    alarmLevel: normalizeHealthStatus(item.alarmLevel),
    accumulatedMinutes: item.accumulatedMinutes,
    phase: item.phase ?? '',
    orderStatus: item.orderStatus ?? '',
    isFile: item.isFile ?? false,
    verdictCode: item.verdictCode ?? '',
    workType: item.workType ?? '',
    hasDiagReport: item.hasDiagReport ?? false,
    diagReportName: item.diagReportName ?? '',
  }
}

// 우선순위: "코드-라벨" 형식으로 표시 (예: 2-높음). 값 없으면 빈 문자열.
function formatPriority(code: string): string {
  return code ? `${code}-${getPriorityLabel(code)}` : ''
}

// 통지상태(phase '2' = 완료)·오더상태가 모두 완료이고 아직 판정값이 없을 때만 '판단' 버튼 노출
function canJudge(row: EquipmentOrderHistoryRow): boolean {
  return !row.verdictCode && row.phase === '2' && row.orderStatus === 'COMPLETE'
}

function openJudgementModal(row: EquipmentOrderHistoryRow): void {
  selectedOrder.value = row
  judgementModalOpen.value = true
}

function openAttachmentFileModal(row: EquipmentOrderHistoryRow): void {
  selectedAttachmentNotiId.value = row.id
  attachmentFileModalOpen.value = true
}

// 통지상태 클릭 → 노티리스트 상세(통지번호 기준)
function openNotiDetailModal(row: EquipmentOrderHistoryRow): void {
  selectedNotiNumber.value = row.notiNumber
  selectedNotiAlarmIssuedAt.value = row.alarmIssuedAt
  notiDetailModalOpen.value = true
}

// 오더상태 클릭 → 오더리스트 상세(오더번호 기준)
function openOrderDetailModal(row: EquipmentOrderHistoryRow): void {
  selectedOrderNo.value = row.orderNumber
  orderDetailModalOpen.value = true
}
</script>

<style scoped lang="scss">
.equipment-order-history-list-panel {
  flex: 1 1 auto;
  min-height: 0;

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
