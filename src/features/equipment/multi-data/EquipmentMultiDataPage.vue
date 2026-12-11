<template>
  <div class="equipment-multi-data-page">
    <PageHeaderContent>
      <EquipmentMultiDataFilter
        :filters="filters"
        @update-filter="updateFilter"
        @reset="handleReset"
        @search="runSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="equipment-multi-data-page__content" padding="16px">
      <SplitPanel :initial-width="360" :min-end-width="chartMinWidth">
        <template #start>
          <ListPanel :applied-filters="appliedFilters" @change="handleSelectionChange" />
        </template>

        <template #end>
          <div ref="detail" class="equipment-multi-data-page__detail">
            <!-- 카드 순서 변경(드래그). 핸들에서만 끌리게 하고 정렬 결과는 charts 에 바로 반영된다. -->
            <VueDraggable
              v-model="charts"
              class="equipment-multi-data-page__charts"
              :style="{ minWidth: `${headerMinWidth}px` }"
              handle=".chart-card__handle"
              :animation="150"
            >
              <ChartCard
                v-for="chart in charts"
                :key="chart.sensorId"
                :chart="chart"
                @update-bucket="changeBucket"
                @header-width="updateHeaderWidth"
              />
            </VueDraggable>

            <div v-if="charts.length === 0" class="equipment-multi-data-page__empty">
              <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
                목록에서 조회할 데이터를 선택해 주세요.
              </Typography>
            </div>
          </div>
        </template>
      </SplitPanel>
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { computed, nextTick, onMounted, reactive, ref, useTemplateRef, watch } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'

import { Typography } from '@/components/app'
import { ContentSurface, PageHeaderContent, SplitPanel } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { recentMinutesRange } from '@/utils/date'
import { toast } from '@/utils/toast'

import ChartCard from './chart/ChartCard.vue'
import { useMultiDataCharts } from './chart/useMultiDataCharts'
import { MULTI_DATA_FILTER_CASCADE, MULTI_DATA_FILTER_FIELDS } from './constants'
import EquipmentMultiDataFilter from './EquipmentMultiDataFilter.vue'
import ListPanel from './list/ListPanel.vue'
import type { MultiDataFilterKey, MultiDataSelection } from './types'

const [periodStart, periodEnd] = recentMinutesRange(30)

const { charts, sync, changeBucket } = useMultiDataCharts()
const headerWidths = reactive(new Map<number, number>())
const chartIds = computed(() => charts.value.map(({ sensorId }) => sensorId))
const headerMinWidth = computed(() =>
  Math.max(0, ...chartIds.value.map((sensorId) => headerWidths.get(sensorId) ?? 0)),
)
watch(chartIds, (ids) => {
  for (const id of headerWidths.keys()) {
    if (!ids.includes(id)) headerWidths.delete(id)
  }
})
const detail = useTemplateRef<HTMLDivElement>('detail')
const scrollbarWidth = ref(0)
useResizeObserver(detail, () => {
  if (detail.value) scrollbarWidth.value = detail.value.offsetWidth - detail.value.clientWidth
})
const chartMinWidth = computed(() => Math.max(640, headerMinWidth.value + scrollbarWidth.value))

function updateHeaderWidth(sensorId: number, width: number): void {
  headerWidths.set(sensorId, width)
}

// 체크한 데이터. 체크한 순서를 유지하므로 마지막 항목이 가장 최근 선택이다.
const selections = ref<MultiDataSelection[]>([])

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<MultiDataFilterKey>({
    fields: MULTI_DATA_FILTER_FIELDS,
    cascade: MULTI_DATA_FILTER_CASCADE,
    defaults: { periodStart, periodEnd },
  })

// 기간은 차트 조회의 필수값이라, 비어 있으면 조회를 막고 안내한다.
// (그냥 조회되면 목록만 갱신되고 이후 체크가 계속 무반응이 된다)
function runSearch(): void {
  if (!filters.periodStart || !filters.periodEnd) {
    toast.warning('기간을 선택해 주세요.')
    return
  }

  handleSearch()

  // 목록 조건이 바뀌었으면 목록이 체크를 비우고, 기간만 바뀌었으면 체크를 유지한다.
  nextTick(() => sync(selections.value, appliedFilters.periodStart, appliedFilters.periodEnd))
}

// 진입 시 기본 조건(기간 최근 30분)으로 한 번 조회해 기본 트리를 보여준다.
// 목록의 조회 신호 구독은 자식 setup 에서 걸리므로 mount 이후에 쏜다.
onMounted(runSearch)

// 조회하면 목록의 체크가 풀리면서 빈 배열이 올라오므로, 남아 있던 카드도 여기서 함께 정리된다.
// 차트 기간은 조회로 확정된 값을 쓴다. (필터만 만지고 조회하지 않으면 카드가 바뀌지 않게)
function handleSelectionChange(next: MultiDataSelection[]): void {
  selections.value = next
  sync(next, appliedFilters.periodStart, appliedFilters.periodEnd)
}
</script>

<style scoped lang="scss">
.equipment-multi-data-page {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__content {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
  }

  // 차트 카드는 아래로 쌓이므로 페이지가 아니라 이 영역 안에서 스크롤
  &__detail {
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow: auto;
    scrollbar-gutter: stable;
  }

  // 드래그 정렬 래퍼. 카드 사이 간격은 상위(__detail)가 아니라 여기서 준다.
  &__charts {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  // 끌고 있는 동안 원래 자리에 남는 카드
  :deep(.sortable-ghost) {
    opacity: 0.4;
  }

  &__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 auto;
  }
}
</style>
