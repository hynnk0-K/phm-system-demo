<template>
  <section class="alarm-list-panel">
    <header class="alarm-list-panel__header">
      <Typography variant="label-lg-b" color="var(--color-neutral-black)">
        알람 목록<Typography
          v-if="equipmentName"
          as="span"
          variant="body-md-sb"
          color="var(--color-system-info-500)"
          >{{ ` · ${equipmentName}` }}</Typography
        >
      </Typography>
    </header>

    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      v-model:sort="sort"
      class="alarm-list-panel__table"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      :error="error"
      row-number-label="No"
    >
      <template #cell-diagTypeCode="{ row }">
        {{ getDiagTypeLabel(row?.original?.diagTypeCode ?? '') }}
      </template>

      <template #cell-dataTypeCode="{ row }">
        {{ getDiagTypeLabel(row?.original?.dataTypeCode ?? '') }}
      </template>

      <template #cell-alarmLevel="{ row }">
        <div class="alarm-list-panel__cell-action">
          <AppChip
            v-if="row?.original"
            :variant="row.original.alarmLevel"
            :label="getStatusLabel(row.original.alarmLevel)"
          />
        </div>
      </template>

      <template #cell-historyDetail="{ row }">
        <div class="alarm-list-panel__cell-action">
          <AppButton
            variant="line"
            size="xs"
            color="var(--color-primary-500)"
            :width="64"
            @click="goToAlarmHistory(row.original)"
          >
            상세보기
          </AppButton>
        </div>
      </template>
    </AppTable>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import { type AlarmResponse, getAlarmList } from '@/apis/alarms/alarmsApi'
import { AppButton, AppChip, Typography } from '@/components/app'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { type HealthStatus, normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime } from '@/utils/date'
import { buildRouteQuery } from '@/utils/routeQuery'

interface AlarmListRow {
  id: number
  equipmentId?: number
  issuedAt: string
  equipmentName: string
  diagTypeCode: string
  dataTypeCode: string
  sensorName: string
  threshold: string
  targetValue: string
  alarmLevel: HealthStatus
  shopNodeId?: number
  mainLineNodeId?: number
  subLineNodeId?: number
  stationNodeId?: number
  unitNodeId?: number
}

const props = defineProps<{
  nodeId?: number
  stationId?: number
  unitId?: number
  equipmentName?: string
}>()

const router = useRouter()

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
// 진단/데이터타입 명칭은 /diag-data-types/tree 기준
const { getLabel: getDiagTypeLabel } = useDiagDataTypeOptions()
const { localizedName, localizedNameField } = useLocalizedName()

// 행 필드명은 서버 응답 필드명에 맞춘다(= accessorKey가 곧 서버 정렬 필드).
// 기준값은 알람 레벨에 따라 다른 응답 필드에서 골라 만드는 파생값이라 서버 정렬 대상이 없다.
const columns = computed<AppTableColumn<AlarmListRow>[]>(() => [
  { accessorKey: 'alarmLevel', header: '알람 레벨', width: 80 },
  { accessorKey: 'issuedAt', header: '발생일시', width: 120 },
  {
    accessorKey: 'equipmentName',
    header: '설비명',
    sortField: localizedNameField('equipmentName'),
  },
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 116 },
  { accessorKey: 'dataTypeCode', header: '데이터타입', width: 116 },
  { accessorKey: 'sensorName', header: '데이터', sortField: localizedNameField('sensorName') },
  { accessorKey: 'threshold', header: '기준값', width: 100, enableSorting: false },
  { accessorKey: 'targetValue', header: '측정값', width: 65 },
  { id: 'historyDetail', header: '알람 이력', width: 104, enableSorting: false },
])

const { rows, total, loading, error, page, pageSize, sort } = useAppTableData<AlarmListRow>(
  async ({ page, pageSize, sort }) => {
    if (props.nodeId === undefined) {
      return { data: [], total: 0 }
    }

    // 선택한 유닛 > 호기 > 서브라인 순서로 조회 범위를 좁힌다.
    const scope =
      props.unitId !== undefined
        ? { unitIds: [props.unitId] }
        : props.stationId !== undefined
          ? { stationIds: [props.stationId] }
          : { subLineIds: [props.nodeId] }
    const result = await callApi(
      () =>
        getAlarmList({
          ...scope,
          page: page - 1,
          size: pageSize,
          // 사용자가 정렬을 지정하면 그 정렬을 우선한다.
          sort: sort ?? ['issuedAt,desc'],
        }),
      {
        errorToast: { text: '알람 목록을 불러오지 못했습니다.' },
      },
    )

    if (!result) {
      return undefined
    }

    return {
      data: result.data.map(toAlarmRow),
      total: result.total,
    }
  },
  {
    refreshDeps: () => [props.nodeId, props.stationId, props.unitId],
  },
)

function toAlarmRow(item: AlarmResponse): AlarmListRow {
  const alarmLevel = normalizeHealthStatus(item.alarmLevel)

  return {
    id: item.id,
    equipmentId: item.equipmentId,
    issuedAt: formatDateTime(item.issuedAt),
    equipmentName:
      localizedName({ nameKo: item.equipmentNameKo, nameEn: item.equipmentNameEn }) ||
      (item.stationName ?? ''),
    diagTypeCode: item.diagTypeCode ?? '',
    dataTypeCode: item.dataTypeCode ?? '',
    sensorName: localizedName({ nameKo: item.sensorNameKo, nameEn: item.sensorNameEn }),
    threshold: resolveThreshold(item, alarmLevel),
    targetValue: item.targetValue ?? '',
    alarmLevel,
    shopNodeId: item.shopNodeId,
    mainLineNodeId: item.mainLineNodeId,
    subLineNodeId: item.subLineNodeId,
    stationNodeId: item.stationNodeId,
    unitNodeId: item.unitNodeId,
  }
}

function resolveThreshold(item: AlarmResponse, alarmLevel: HealthStatus): string {
  const value =
    alarmLevel === 'alert'
      ? (item.thresholdAlertMax ?? item.thresholdAlertMin)
      : alarmLevel === 'warning'
        ? (item.thresholdWarningMax ?? item.thresholdWarningMin)
        : (item.thresholdNormalMax ?? item.thresholdNormalMin)

  return value === undefined ? '' : String(value)
}

// 선택한 알람의 위치, 설비, 진단타입과 상태를 알람 이력 필터로 전달한다.
function goToAlarmHistory(row: AlarmListRow): void {
  const query = buildRouteQuery({
    shop: row.shopNodeId,
    mainLine: row.mainLineNodeId,
    subLine: row.subLineNodeId,
    station: row.stationNodeId,
    unit: row.unitNodeId ?? props.unitId,
    equipmentId: row.equipmentId,
    diagnosisType: row.diagTypeCode,
    alarmStatus: row.alarmLevel,
  })

  router.push({ name: 'equipment-alarm-history', query })
}
</script>

<style scoped lang="scss">
.alarm-list-panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;

  &__header {
    display: flex;
    align-items: center;
    flex: 0 0 auto;
    height: 34px;
    padding-bottom: 16px;
  }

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
