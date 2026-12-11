<template>
  <ContentSection title="알람 이력" class="equipment-alarm-history-list-panel">
    <template #header-right>
      <AppButton
        class="equipment-alarm-history-list-panel__action-button"
        size="sm"
        variant="ghost"
        @click="handleExportExcel"
      >
        <span class="equipment-alarm-history-list-panel__button-content">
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
      empty-text="알람 이력이 없습니다."
    >
      <template #cell-diagTypeCode="{ row }">
        {{ getDiagDataTypeLabel(row.original.diagTypeCode) }}
      </template>
      <template #cell-dataTypeCode="{ row }">
        {{ getDiagDataTypeLabel(row.original.dataTypeCode) }}
      </template>
      <template #cell-sensorName="{ row }">
        <Typography
          variant="label-md-r"
          color="var(--color-primary-500)"
          line-height="16px"
          ellipsis
          link
          @click="goToData(row.original)"
        >
          {{ row?.original?.sensorName }}
        </Typography>
      </template>
      <template #cell-alarmLevel="{ row }">
        <div class="equipment-alarm-history-list-panel__alarm-level">
          <AppChip
            :variant="row.original.alarmLevel"
            :label="getStatusLabel(row.original.alarmLevel)"
          />
        </div>
      </template>
      <template #cell-confirm="{ row }">
        <div
          v-if="row?.original?.isConfirmed"
          class="equipment-alarm-history-list-panel__confirmed"
        >
          <Typography variant="label-md-r" color="var(--color-neutral-black)" line-height="16px">
            {{ row.original.confirmedAt }}
          </Typography>
          <Typography variant="label-md-m" color="var(--color-neutral-black)" line-height="16px">
            {{ row.original.confirmedByName }}
          </Typography>
        </div>
        <AppButton v-else size="sm" tone="primary" @click="handleConfirm(row.original)">
          확인
        </AppButton>
      </template>
      <!-- PM 전송 상태(PM_SENT_TYPE). 전송 완료(DONE)면 재전송 불가 -->
      <template #cell-alarmSentStatus="{ row }">
        <AppButton
          size="sm"
          variant="line"
          tone="primary"
          :disabled="row?.original?.alarmSentStatus === 'DONE'"
          @click="openNoticeRequestModal(row.original)"
        >
          {{ convertAlarmSentStatus(row.original.alarmSentStatus) || '전송' }}
        </AppButton>
      </template>
    </AppTable>

    <NoticeRequestModal
      v-model="noticeRequestModalOpen"
      :alarm-id="selectedAlarm?.id"
      :noti-number="selectedAlarm?.notiNumber"
      :equipment-no="selectedAlarm?.equipmentNo"
      :alarm-level="selectedAlarm?.alarmLevel"
      :send-status="selectedAlarm?.alarmSentStatus"
      @submitted="refresh"
    />
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  type AlarmExcelExportParams,
  type AlarmResponse,
  confirmAlarm,
  exportAlarmExcel,
  getAlarmList,
} from '@/apis/alarms/alarmsApi'
import { AppButton, AppChip, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { toIdsParam, toValuesParam } from '@/utils/convert'
import {
  formatDate,
  formatDateTime,
  minutesRangeAround,
  toDisplayDate,
  toIsoDateTime,
} from '@/utils/date'
import { buildExcelFileName } from '@/utils/excelExport'
import { saveBlob } from '@/utils/file'
import { buildRouteQuery } from '@/utils/routeQuery'

import type { EquipmentAlarmHistoryFilterKey, EquipmentAlarmHistoryRow } from '../types'
import NoticeRequestModal from './NoticeRequestModal.vue'

const props = defineProps<{
  appliedFilters: Record<EquipmentAlarmHistoryFilterKey, string>
}>()

const router = useRouter()

const noticeRequestModalOpen = ref(false)
const selectedAlarm = ref<EquipmentAlarmHistoryRow>()

const convertAlarmSentStatus = (row: string): string => {
  if (getSendStatusLabel(row) !== 'PENDING') return '전송'
  return '대기'
}

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const { getLabel: getSendStatusLabel } = useCodeOptions('PM_SENT_TYPE')
const { getLabel: getDiagDataTypeLabel } = useDiagDataTypeOptions()

const { localizedName, localizedNameField } = useLocalizedName()

const columns = computed<AppTableColumn<EquipmentAlarmHistoryRow>[]>(() => [
  { accessorKey: 'alarmLevel', header: '알람 레벨', width: 88 },
  { accessorKey: 'issuedAt', header: '발생 일시', width: 120 },
  { accessorKey: 'shopName', header: '샵', width: 108 },
  { accessorKey: 'mainLineName', header: '메인라인', width: 108 },
  { accessorKey: 'subLineName', header: '설비', width: 108 },
  { accessorKey: 'stationName', header: '호기', width: 108 },
  {
    accessorKey: 'equipmentName',
    header: '설비명',
    width: 120,
    sortField: localizedNameField('equipmentName'),
  },
  { accessorKey: 'equipmentNo', header: '설비번호', width: 108 },
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 108 },
  { accessorKey: 'dataTypeCode', header: '데이터타입', width: 108 },
  {
    accessorKey: 'sensorName',
    header: '데이터',
    width: 140,
    sortField: localizedNameField('sensorName'),
  },
  { accessorKey: 'thresholdAlertMax', header: '주의기준', width: 96 },
  { accessorKey: 'thresholdWarningMax', header: '경고기준', width: 96 },
  { accessorKey: 'targetValue', header: '측정', width: 88 },
  {
    id: 'confirm',
    accessorKey: 'isConfirmed',
    header: '알람 확인',
    width: 132,
    enableSorting: false,
  },
  { accessorKey: 'alarmSentStatus', header: 'PM 전송', width: 96, enableSorting: false },
])

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<EquipmentAlarmHistoryRow>(
    async ({ page: currentPage, pageSize: currentPageSize, sort }) => {
      const result = await callApi(
        () =>
          getAlarmList({
            page: currentPage - 1,
            size: currentPageSize,
            sort,
            ...buildAlarmFilterParams(props.appliedFilters),
          }),
        { errorToast: { text: '알람 이력을 불러오지 못했습니다.' } },
      )
      if (!result) return

      return { data: result.data.map(mapResponseToRow), total: result.total }
    },
    // 기본은 최신순(발생 일시 내림차순). 컬럼 헤더로 다른 정렬을 고르면 그 정렬로 바뀐다.
    { initialSort: [{ field: 'issuedAt', order: 'desc' }] },
  )

// 목록 조회·엑셀 내보내기가 공유하는 필터 파라미터 (페이징/정렬 제외)
function buildAlarmFilterParams(
  f: Record<EquipmentAlarmHistoryFilterKey, string>,
): AlarmExcelExportParams {
  return {
    shopIds: toIdsParam(f.shop),
    mainLineIds: toIdsParam(f.mainLine),
    subLineIds: toIdsParam(f.subLine),
    stationIds: toIdsParam(f.station),
    unitIds: toIdsParam(f.unit),
    equipmentIds: toIdsParam(f.equipmentId),
    diagTypeCodes: toValuesParam(f.diagnosisType),
    typeCodes: toValuesParam(f.dataType),
    alarmLevels: toValuesParam(f.alarmStatus),
    isConfirmed: f.confirmStatus ? f.confirmStatus === 'true' : undefined,
    alarmSentStatuses: toValuesParam(f.pmSendStatus),
    // 디바이스 연결 알람은 이력에서 제외
    excludeTypeCodes: ['DEVICE_CONN'],
    startDate: toIsoDateTime(f.periodStart),
    endDate: toIsoDateTime(f.periodEnd),
  }
}

// 엑셀 내보내기 — 현재 필터 그대로 서버 export 호출 후, 공통 필터 기반 파일명으로 저장
async function handleExportExcel(): Promise<void> {
  const blob = await callApi(() => exportAlarmExcel(buildAlarmFilterParams(props.appliedFilters)), {
    errorToast: { text: '엑셀 다운로드에 실패했습니다.' },
  })
  if (!blob) return

  const f = props.appliedFilters
  const fileName = buildExcelFileName(
    '알람 이력',
    {
      periodStart: f.periodStart,
      periodEnd: f.periodEnd,
      diagnosisType: f.diagnosisType,
      dataType: f.dataType,
      alarmStatus: f.alarmStatus,
    },
    { diagDataType: getDiagDataTypeLabel, healthStatus: getStatusLabel },
  )
  saveBlob(blob, fileName)
}

function mapResponseToRow(item: AlarmResponse): EquipmentAlarmHistoryRow {
  return {
    id: item.id,
    equipmentId: item.equipmentId,
    sensorId: item.sensorId,
    issuedAt: formatDateTime(item.issuedAt),
    shopName: item.shopName ?? '',
    mainLineName: item.mainLineName ?? '',
    subLineName: item.subLineName ?? '',
    stationName: item.stationName ?? '',
    shopNodeId: item.shopNodeId,
    mainLineNodeId: item.mainLineNodeId,
    subLineNodeId: item.subLineNodeId,
    stationNodeId: item.stationNodeId,
    diagTypeCode: item.diagTypeCode ?? '',
    equipmentName: localizedName({ nameKo: item.equipmentNameKo, nameEn: item.equipmentNameEn }),
    equipmentNo: item.equipmentNo ?? '',
    dataTypeCode: item.dataTypeCode ?? '',
    sensorName: localizedName({ nameKo: item.sensorNameKo, nameEn: item.sensorNameEn }),
    // 백엔드 alert=주의기준, warning=경고기준
    thresholdAlertMax: item.thresholdAlertMax != null ? String(item.thresholdAlertMax) : '',
    thresholdWarningMax: item.thresholdWarningMax != null ? String(item.thresholdWarningMax) : '',
    targetValue: item.targetValue ?? '',
    alarmLevel: normalizeHealthStatus(item.alarmLevel),
    isConfirmed: item.isConfirmed === true,
    confirmedAt: formatDate(item.confirmedAt),
    confirmedByName: item.confirmedByName ?? '',
    alarmSentStatus: item.alarmSentStatus ?? '',
    notiNumber: item.notiNumber ?? '',
  }
}

async function handleConfirm(row: EquipmentAlarmHistoryRow): Promise<void> {
  const ok = await callApi(() => confirmAlarm(row.id).then(() => true), {
    successToast: { text: '알람을 확인했습니다.' },
    errorToast: { text: '알람 확인에 실패했습니다.' },
  })
  if (ok) await refresh()
}

function openNoticeRequestModal(row: EquipmentAlarmHistoryRow): void {
  selectedAlarm.value = row
  noticeRequestModalOpen.value = true
}

// '데이터' 링크: 해당 행의 노드/타입 정보를 쿼리로 넘겨 데이터 화면 필터를 prefill
function goToData(row: EquipmentAlarmHistoryRow): void {
  const query = buildRouteQuery({
    shop: row.shopNodeId,
    mainLine: row.mainLineNodeId,
    subLine: row.subLineNodeId,
    station: row.stationNodeId,
    equipmentId: row.equipmentId,
    diagnosisType: row.diagTypeCode,
    dataType: row.dataTypeCode,
    // 데이터 화면에서 이 센서 행을 자동 선택하도록 sensorId 전달
    sensorId: row.sensorId,
  })

  // 기간: VM은 date 단위라 발생 날짜 그대로, 그 외(datetime)는 발생일시 ±10분
  if (row.diagTypeCode === 'VM') {
    const day = toDisplayDate(row.issuedAt)
    if (day) {
      query.periodStart = day
      query.periodEnd = day
    }
  } else {
    const period = minutesRangeAround(row.issuedAt, 10)
    if (period) {
      query.periodStart = period[0]
      query.periodEnd = period[1]
    }
  }

  router.push({ name: 'equipment-data', query })
}
</script>

<style scoped lang="scss">
.equipment-alarm-history-list-panel {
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

  &__confirmed {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__alarm-level {
    display: flex;
    align-items: center;
    justify-content: center;
  }
}
</style>
