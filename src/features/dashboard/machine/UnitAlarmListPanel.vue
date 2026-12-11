<template>
  <section class="unit-alarm-list-panel">
    <header class="unit-alarm-list-panel__header">
      <Typography variant="label-lg-b" color="var(--color-neutral-black)">
        알람 목록<Typography
          v-if="unitName"
          as="span"
          variant="body-md-sb"
          color="var(--color-system-info-500)"
          >{{ ` · ${unitName}` }}</Typography
        >
      </Typography>
    </header>

    <AppTable
      class="unit-alarm-list-panel__table"
      :columns="columns"
      :data="rows"
      :total="rows.length"
      :loading="loading"
      :error="error"
      hide-footer
      row-number-label="No"
      empty-text="현재 발생 중인 알람이 없습니다."
    >
      <template #cell-alarmLevel="{ row }">
        <div class="unit-alarm-list-panel__cell-action">
          <AppChip
            :variant="row.original.alarmLevel"
            :label="getStatusLabel(row.original.alarmLevel)"
          />
        </div>
      </template>

      <template #cell-diagTypeCode="{ row }">
        {{ getDiagTypeLabel(row.original.diagTypeCode) || row.original.diagTypeCode }}
      </template>

      <template #cell-dataTypeCode="{ row }">
        {{ getDiagTypeLabel(row.original.dataTypeCode) || row.original.dataTypeCode }}
      </template>

      <template #cell-historyDetail="{ row }">
        <div class="unit-alarm-list-panel__cell-action">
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

import type { StationUnitsResult } from '@/apis/dashboard/dashboardApi'
import { AppButton, AppChip, Typography } from '@/components/app'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { type HealthStatus, normalizeHealthStatus } from '@/constants/healthStatus'
import { formatDateTime } from '@/utils/date'
import { buildRouteQuery } from '@/utils/routeQuery'

interface UnitAlarmRow {
  id: string
  unitId?: number
  alarmLevel: HealthStatus
  // 정렬용 원본 시각과 표시용 문자열을 따로 둔다.
  issuedAtRaw: string
  issuedAt: string
  equipmentId?: number
  equipmentName: string
  diagTypeCode: string
  dataTypeCode: string
  sensorName: string
  alarmValue: string
}

// 유닛 목록과 같은 호기 유닛 응답의 abnormalTags(지금 주의·경고·OFF인 태그와 최근 미확인 알람)를 그린다.
// 그래서 유닛 목록의 WARN·ALERT·OFF 건수와 이 목록의 행 수가 항상 같다.
const props = defineProps<{
  data?: StationUnitsResult
  loading?: boolean
  error?: boolean
  unitId?: number
  unitName?: string
}>()

const router = useRouter()
const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const { getLabel: getDiagTypeLabel } = useDiagDataTypeOptions()
const { localizedName } = useLocalizedName()

const columns: AppTableColumn<UnitAlarmRow>[] = [
  { accessorKey: 'alarmLevel', header: '알람 레벨', width: 80, enableSorting: false },
  { accessorKey: 'issuedAt', header: '발생일시', width: 120, enableSorting: false },
  { accessorKey: 'equipmentName', header: '설비명', enableSorting: false },
  { accessorKey: 'diagTypeCode', header: '진단타입', width: 116, enableSorting: false },
  { accessorKey: 'dataTypeCode', header: '데이터타입', width: 116, enableSorting: false },
  { accessorKey: 'sensorName', header: '데이터', enableSorting: false },
  { accessorKey: 'alarmValue', header: '측정값', width: 65, enableSorting: false },
  { id: 'historyDetail', header: '알람 이력', width: 104, enableSorting: false },
]

// 선택한 유닛이 있으면 그 유닛만, 없으면 호기 전체. 최신 발생순으로 보여준다.
const rows = computed<UnitAlarmRow[]>(() =>
  (props.data?.units ?? [])
    .filter((unit) => props.unitId === undefined || unit.unitNodeId === props.unitId)
    .flatMap((unit) =>
      (unit.abnormalTags ?? []).map((tag) => ({
        id: `${unit.unitNodeId}-${tag.sensorId}`,
        unitId: unit.unitNodeId,
        // 미확인 알람이 없으면 태그의 현재 상태를 레벨로 쓴다.
        alarmLevel: normalizeHealthStatus(tag.alarmLevel ?? tag.status),
        issuedAtRaw: tag.alarmIssuedAt ?? '',
        issuedAt: formatDateTime(tag.alarmIssuedAt),
        equipmentId: tag.equipmentId,
        equipmentName: tag.equipmentName ?? '',
        diagTypeCode: tag.diagTypeCode ?? '',
        dataTypeCode: tag.dataTypeCode ?? '',
        sensorName:
          localizedName({
            nameKo: tag.sensorNameKo ?? undefined,
            nameEn: tag.sensorNameEn ?? undefined,
          }) ||
          (tag.tagName ?? ''),
        alarmValue: tag.alarmValue ?? '',
      })),
    )
    .sort((a, b) => b.issuedAtRaw.localeCompare(a.issuedAtRaw)),
)

function goToAlarmHistory(row: UnitAlarmRow): void {
  const scope = props.data
  router.push({
    name: 'equipment-alarm-history',
    query: buildRouteQuery({
      shop: scope?.shopNodeId,
      mainLine: scope?.mainLineNodeId,
      subLine: scope?.sublineNodeId,
      station: scope?.stationNodeId,
      unit: row.unitId,
      equipmentId: row.equipmentId,
      diagnosisType: row.diagTypeCode,
      alarmStatus: row.alarmLevel,
    }),
  })
}
</script>

<style scoped lang="scss">
.unit-alarm-list-panel {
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
