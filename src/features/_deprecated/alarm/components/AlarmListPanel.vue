<template>
  <ContentSurface class="alarm-list-panel">
    <ContentSection title="전체 알람 목록" class="alarm-list-panel__section">
      <template #header-left>
        <FilterChips :chips="filterChips" @remove="emit('remove-filter', $event)" />
      </template>
      <template #header-right>
        <AppButton variant="line" size="sm" @click="handleExcelDownload">
          <Icon name="download" :size="16" color="var(--color-primary-500)" />
          엑셀 다운로드
        </AppButton>
      </template>

      <AppTable
        v-model:page="page"
        v-model:page-size="pageSize"
        :columns="columns"
        :data="rows"
        :total="total"
        :loading="loading"
        :get-row-id="(row) => row.id"
      >
        <template #cell-equipmentNumber="{ row }">
          <span class="alarm-list-panel__link">{{ row.original.equipmentNumber }}</span>
        </template>

        <template #cell-level="{ row }">
          <AppBadge :variant="row.original.level" :label="levelLabel(row.original.level)" />
        </template>

        <template #cell-confirmed="{ row }">
          <AppButton
            size="sm"
            :tone="row.original.confirmed ? 'secondary' : 'primary'"
            :disabled="row.original.confirmed"
            @click="confirmAlarm(row.original)"
          >
            확인
          </AppButton>
        </template>

        <template #cell-pmSent="{ row }">
          <AppButton
            size="sm"
            :disabled="row.original.pmSent"
            @click="openPmTransfer(row.original)"
          >
            전송
          </AppButton>
        </template>
      </AppTable>
    </ContentSection>
  </ContentSurface>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppBadge, AppButton, Icon } from '@/components/app'
import { ContentSection, ContentSurface } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import type { SearchFilterChip } from '@/composables/useSearchFilter'
import { toast } from '@/utils/toast'

import type { AlarmFilterKey, AlarmLevel, AlarmListSearchParams, AlarmRow } from '../types'

const props = defineProps<{
  searchParams: AlarmListSearchParams
  filterChips: SearchFilterChip[]
}>()

const emit = defineEmits<{
  'remove-filter': [key: AlarmFilterKey]
}>()

const columns: AppTableColumn<AlarmRow>[] = [
  { accessorKey: 'occurredAt', header: '발생일시', width: 132 },
  { accessorKey: 'mainLine', header: '메인라인', width: 100 },
  { accessorKey: 'subLine', header: '서브라인', width: 100 },
  { accessorKey: 'equipmentName', header: '설비명' },
  { accessorKey: 'equipmentNumber', header: '설비번호', width: 110 },
  { accessorKey: 'item', header: '항목', width: 160 },
  { accessorKey: 'baseValue', header: '기준값', width: 90 },
  { accessorKey: 'stateValue', header: '상태값', width: 90 },
  { accessorKey: 'level', header: '구분', width: 92 },
  { accessorKey: 'confirmed', header: '알람 확인', width: 88 },
  { accessorKey: 'pmSent', header: 'PM 전송', width: 84 },
]

const levelLabelMap: Record<AlarmLevel, string> = {
  alert: 'Alert',
  warning: 'Warning',
}

function levelLabel(level: AlarmLevel): string {
  return levelLabelMap[level]
}

// TODO: 실제 알람 목록 API 연결 (현재는 표시용 mock)
const mockRows: AlarmRow[] = [
  {
    id: 10045510,
    occurredAt: '2026.01.14 15:50',
    mainLine: '전국',
    subLine: '공정1',
    equipmentName: '양극 이성 에인 믹서기',
    equipmentNumber: '10045510',
    item: '인버터 피드백 주파수',
    baseValue: '12',
    stateValue: '12.5',
    level: 'alert',
    confirmed: false,
    pmSent: false,
  },
  {
    id: 10045511,
    occurredAt: '2026.01.14 14:40',
    mainLine: '전국',
    subLine: '공정2',
    equipmentName: '양극 이성 에인 믹서기',
    equipmentNumber: '10045511',
    item: '인버터 피드백 주파수',
    baseValue: '8',
    stateValue: '8.3',
    level: 'warning',
    confirmed: true,
    pmSent: false,
  },
  {
    id: 10045512,
    occurredAt: '2026.01.14 13:22',
    mainLine: '조립',
    subLine: '공정1',
    equipmentName: '음극 코팅 건조기',
    equipmentNumber: '10045512',
    item: '챔버 온도',
    baseValue: '120',
    stateValue: '134.2',
    level: 'alert',
    confirmed: false,
    pmSent: true,
  },
  {
    id: 10045513,
    occurredAt: '2026.01.14 11:08',
    mainLine: '조립',
    subLine: '공정3',
    equipmentName: '권취기 2호',
    equipmentNumber: '10045513',
    item: '장력 편차',
    baseValue: '5',
    stateValue: '6.1',
    level: 'warning',
    confirmed: false,
    pmSent: false,
  },
  {
    id: 10045514,
    occurredAt: '2026.01.14 09:47',
    mainLine: '전국',
    subLine: '공정2',
    equipmentName: '전해액 주입기',
    equipmentNumber: '10045514',
    item: '주입 압력',
    baseValue: '2.0',
    stateValue: '2.4',
    level: 'alert',
    confirmed: true,
    pmSent: true,
  },
  {
    id: 10045515,
    occurredAt: '2026.01.13 18:30',
    mainLine: '조립',
    subLine: '공정1',
    equipmentName: '활성화 챔버',
    equipmentNumber: '10045515',
    item: '셀 전압',
    baseValue: '3.6',
    stateValue: '3.9',
    level: 'warning',
    confirmed: false,
    pmSent: false,
  },
]

const filteredMockRows = computed(() => {
  const { equipmentScope, processScope } = props.searchParams

  return mockRows.filter((row) => {
    if (equipmentScope && row.mainLine !== equipmentScope) {
      return false
    }
    if (processScope && row.subLine !== processScope) {
      return false
    }
    return true
  })
})

const { rows, total, loading, page, pageSize } = useAppTableData<AlarmRow>(
  async ({ page: currentPage, pageSize: currentPageSize }) => {
    const start = (currentPage - 1) * currentPageSize

    return {
      data: filteredMockRows.value.slice(start, start + currentPageSize),
      total: filteredMockRows.value.length,
    }
  },
  {
    // AlarmListPage가 onSearch에서 searchParams 객체를 새로 만들어 이미 매번 재조회한다.
    // 공통 조회 신호까지 구독하면 더블 패치라 끈다.
    // TODO(alarm): AlarmList 개발 미완. searchParams 흐름 정리되면 공통 조회 신호 방식으로
    //   통일하고 이 opt-out(refreshOnSearch:false)과 searchParams refreshDeps 제거 검토.
    refreshDeps: () => [props.searchParams],
    refreshOnSearch: false,
  },
)

function confirmAlarm(row: AlarmRow): void {
  row.confirmed = true
  toast.success(`${row.equipmentNumber} 알람을 확인 처리했습니다.`, { title: '알람 확인' })
}

function openPmTransfer(row: AlarmRow): void {
  // TODO: PM 전송 모달 연동
  toast.success(`${row.equipmentNumber} PM 전송을 요청했습니다.`, { title: 'PM 전송' })
  row.pmSent = true
}

function handleExcelDownload(): void {
  // TODO: 실제 엑셀 다운로드 API 연결
  toast.success('알람 리스트를 엑셀로 다운로드했습니다.', { title: '엑셀 다운로드' })
}
</script>

<style scoped lang="scss">
.alarm-list-panel {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;

  &__section {
    flex: 1 1 auto;
    min-height: 0;
    padding: 16px;
  }

  &__link {
    color: var(--color-primary-500);
    cursor: pointer;
    @include typography('label-md-r');

    &:hover {
      text-decoration: underline;
    }
  }
}
</style>
