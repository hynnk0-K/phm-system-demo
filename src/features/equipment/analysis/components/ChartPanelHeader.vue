<template>
  <header class="chart-panel-header">
    <div class="chart-panel-header__title">
      <div
        v-for="item in titleItems"
        :key="`${item.diagTypeName}-${item.label}`"
        class="chart-panel-header__title-item"
      >
        <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)" nowrap>
          {{ item.diagTypeName }}
        </Typography>
        <span class="chart-panel-header__dot" aria-hidden="true" />
        <Typography variant="label-lg-m" color="var(--color-primary-500)" nowrap>
          {{ item.label }}
        </Typography>
      </div>
    </div>

    <div class="chart-panel-header__actions">
      <!-- 기간비교는 기간이 구분축이라 집계 단위·겹쳐보기 대신 비교 중인 기간을 보여준다. -->
      <div v-if="chart.periodCompare" class="chart-panel-header__periods">
        <div
          v-for="(item, index) in chart.series"
          :key="item.label"
          class="chart-panel-header__period"
        >
          <Typography variant="label-lg-b" :color="seriesColor(index)" nowrap>
            기간{{ index + 1 }}
          </Typography>
          <Typography variant="label-md-r" color="var(--color-neutral-gray-700)" nowrap>
            {{ item.label }}
          </Typography>
        </div>
      </div>

      <!-- 진동은 집계 단위·겹쳐보기·캔들 대신 Heatmap·3D Plot 진입만 둔다. -->
      <SpectrumActions v-else-if="chart.vmKind === 'vibration'" :sensor-id="chart.chartId" />

      <BucketSelect
        v-else-if="!isVibration"
        :model-value="chart.bucket"
        :items="bucketItems"
        @update:model-value="(bucket) => emit('update-bucket', bucket)"
      />

      <!-- 겹쳐보기·캔들은 진동에서 지원하지 않는다. (전용 트렌드에 대응 API가 없다) -->
      <template v-if="!isVibration">
        <slot name="compare" />

        <AppButton
          class="chart-panel-header__candle"
          :class="{ 'chart-panel-header__candle--active': chart.candle }"
          size="xs"
          variant="line"
          tone="primary"
          icon
          :width="32"
          :aria-pressed="chart.candle"
          aria-label="캔들차트"
          @click="emit('candle-click')"
        >
          <Icon name="candlestick_chart" :size="20" color="var(--color-primary-500)" />
        </AppButton>

        <!-- 라인차트 ↔ 설비 통계 분류 뷰 전환 -->
        <AppButton
          class="chart-panel-header__stats"
          :class="{ 'chart-panel-header__stats--active': statsActive }"
          size="xs"
          variant="line"
          tone="primary"
          icon
          :width="32"
          :aria-pressed="statsActive"
          aria-label="통계"
          @click="emit('stats-click')"
        >
          <Icon name="bar_chart" :size="20" color="var(--color-primary-500)" />
        </AppButton>
      </template>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppButton, Icon, Typography } from '@/components/app'
import { CANDLE_BUCKET_ITEMS, DATA_BUCKET_ITEMS, type DataBucket } from '@/constants/dataBucket'

import BucketSelect from '../../components/BucketSelect.vue'
import SpectrumActions from '../../components/vibration/SpectrumActions.vue'
import { type AnalysisChart, isVibrationChart } from '../composables/useAnalysisCharts'
import { seriesColor } from '../constants'

const props = defineProps<{
  chart: AnalysisChart
  // 설비를 여러 개 조회한 경우. 제목을 설비로 구분한다.
  showEquipment?: boolean
  // 통계 뷰가 켜져 있는지. 버튼 활성 표시에 쓴다.
  statsActive?: boolean
}>()

const emit = defineEmits<{
  'update-bucket': [bucket: DataBucket]
  'candle-click': []
  'stats-click': []
}>()

// 시리즈마다 `진단타입 · 구분값` 한 쌍씩 보여준다.
const titleItems = computed(() => {
  // 기간비교는 데이터가 하나뿐이고 기간은 오른쪽에 따로 적는다.
  const series = props.chart.periodCompare ? props.chart.series.slice(0, 1) : props.chart.series

  const items = series.map((item) => ({
    diagTypeName: item.diagTypeName,
    label: props.showEquipment ? item.equipmentName : item.sensorName,
  }))

  // 같은 설비의 데이터를 여러 개 겹치면 쌍이 그대로 겹치므로 중복은 걷어낸다.
  return items.filter(
    (item, index) =>
      items.findIndex(
        (found) => found.diagTypeName === item.diagTypeName && found.label === item.label,
      ) === index,
  )
})

// 캔들차트일 때는 raw 를 고를 수 없다.
const bucketItems = computed(() => (props.chart.candle ? CANDLE_BUCKET_ITEMS : DATA_BUCKET_ITEMS))

const isVibration = computed(() => isVibrationChart(props.chart))
</script>

<style scoped lang="scss">
.chart-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-width: 0;

  &__title {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 16px;
    min-width: 0;
  }

  &__title-item {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  // 진단타입과 뒤따르는 구분값 사이 구분점
  &__dot {
    flex-shrink: 0;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-500);
    border-radius: 50%;
  }

  &__actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 6px;
  }

  &__periods {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 12px;
  }

  &__period {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  // 활성 상태는 배경만 다르다. (테두리/아이콘 색은 동일)
  &__candle--active,
  &__stats--active {
    background-color: var(--color-primary-100);
  }
}
</style>
