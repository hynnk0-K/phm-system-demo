<template>
  <AppModal
    :model-value="modelValue"
    title="알람 목록"
    width="1000px"
    cancel-label="취소"
    confirm-label="확인"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="emit('update:modelValue', false)"
  >
    <div class="plc-backup-alarm-list-modal">
      <div class="plc-backup-alarm-list-modal__filter">
        <div class="plc-backup-alarm-list-modal__period">
          <AppDateRangePicker
            :model-value="[filters.startedAt, filters.endedAt]"
            start-label="기간"
            type="datetime"
            @update:model-value="handlePeriodChange"
          />
        </div>

        <div class="plc-backup-alarm-list-modal__actions">
          <AppButton size="sm" variant="line" color="var(--color-primary-500)" @click="reset">
            초기화
          </AppButton>
          <AppButton size="sm" @click="search">조회</AppButton>
        </div>
      </div>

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
        empty-text="알람 목록이 없습니다."
        class="plc-backup-alarm-list-modal__table"
      />
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue'

import { type AlarmResponse, getAlarmList } from '@/apis/alarms/alarmsApi'
import { AppButton, AppDateRangePicker, AppModal } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'
import { formatDateTime, recentMinutesRange, toIsoDateTime } from '@/utils/date'

interface AlarmListFilters {
  startedAt?: string
  endedAt?: string
}

interface AlarmListRow {
  id: number
  targetName: string
  message: string
  description: string
  issuedAt: string
}

const props = defineProps<{
  modelValue: boolean
  // 현재 선택한 라인(전극/조립/활성화) 노드 ID로 알람을 필터링한다.
  nodeId?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const [defaultStartedAt, defaultEndedAt] = recentMinutesRange(60 * 24)
const filters = reactive<AlarmListFilters>({
  startedAt: defaultStartedAt,
  endedAt: defaultEndedAt,
})

function resetFilters(): void {
  const [start, end] = recentMinutesRange(60 * 24)
  filters.startedAt = start
  filters.endedAt = end
}

// 기간 range 피커 값을 시작/종료 필터에 반영
function handlePeriodChange(value: AppDateRangeValue): void {
  filters.startedAt = value[0]
  filters.endedAt = value[1]
}

const columns: AppTableColumn<AlarmListRow>[] = [
  { accessorKey: 'targetName', header: '타겟명', width: 212 },
  { accessorKey: 'message', header: '메시지', width: 212 },
  { accessorKey: 'description', header: '설명', width: 212 },
  { accessorKey: 'issuedAt', header: '발생시간', width: 212 },
]

const { rows, total, loading, error, page, pageSize, sort, refresh } =
  useAppTableData<AlarmListRow>(
    async ({ page: currentPage, pageSize: currentPageSize, sort }) => {
      const result = await callApi(
        () =>
          getAlarmList({
            page: currentPage - 1,
            size: currentPageSize,
            sort,
            // PLC 백업 = 디바이스 연결/인터페이스 알람만 조회
            alarmTypeCode: 'DEVICE_CONN',
            // 알람은 메인라인 기준 — 현재 라인(전극/조립/활성화) 노드로 필터
            mainLineIds: props.nodeId != null ? [props.nodeId] : undefined,
            startDate: toIsoDateTime(filters.startedAt),
            endDate: toIsoDateTime(filters.endedAt),
          }),
        { errorToast: { text: '알람 목록을 불러오지 못했습니다.' } },
      )
      if (!result) return

      return { data: result.data.map(mapResponseToRow), total: result.total }
    },
    { immediate: false, refreshOnSearch: false },
  )

function mapResponseToRow(item: AlarmResponse): AlarmListRow {
  return {
    id: item.id ?? 0,
    targetName: item.targetName ?? '',
    message: item.message ?? '',
    description: item.description ?? '',
    issuedAt: formatDateTime(item.issuedAt),
  }
}

// 모달 열 때마다 기간을 최근 24시간으로 초기화 후 조회
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      resetFilters()
      refresh()
    }
  },
  { immediate: true },
)

function reset(): void {
  resetFilters()
  refresh()
}

function search(): void {
  refresh()
}
</script>

<style scoped lang="scss">
.plc-backup-alarm-list-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 376px;

  &__filter {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 64px;
    padding: 16px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    background: var(--color-neutral-white);
  }

  &__period,
  &__actions {
    display: flex;
    align-items: center;
  }

  &__period {
    gap: 4px;
  }

  &__actions {
    gap: 6px;
  }

  &__table {
    flex: 1 1 auto;
    min-height: 304px;
    max-height: 304px;
  }
}
</style>
