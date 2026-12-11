<template>
  <div ref="cardRef" class="drawing-widget" :style="boundedStyle">
    <div ref="handleRef" class="drawing-widget__header">
      <div class="drawing-widget__title">
        <Typography variant="body-md-b" color="var(--color-neutral-black)">
          {{ detail.title }}
        </Typography>
        <AppButton
          class="drawing-widget__navigate"
          variant="ghost"
          size="xs"
          icon
          :width="24"
          :aria-label="`${detail.title} 바로가기`"
          title="바로가기"
          @pointerdown.stop
          @click="emit('navigate')"
        >
          <Icon name="north_east" :size="18" color="var(--color-neutral-gray-600)" />
        </AppButton>
      </div>
      <AppButton
        class="drawing-widget__close"
        variant="ghost"
        size="xs"
        icon
        :width="24"
        aria-label="닫기"
        @pointerdown.stop
        @click="emit('close')"
      >
        <Icon name="close" :size="16" color="var(--color-neutral-gray-600)" />
      </AppButton>
    </div>

    <!-- 초기화(init) 상태 버튼: 아직 수집 전이라 통계·그래프 대신 안내 문구만 보여준다. -->
    <div v-if="isInit" class="drawing-widget__init">
      <Icon name="info" :size="24" color="var(--color-primary-500)" />
      <Typography variant="body-md-m" color="var(--color-neutral-black)">
        데이터가 초기화 상태입니다.
      </Typography>
      <Typography variant="body-xs-m" color="var(--color-neutral-gray-500)">
        데이터 수집이 시작되면 표시됩니다.
      </Typography>
    </div>

    <!-- 메인라인·서브라인·호기 팝업 공통 화면. 호기는 유닛마다 행 묶음(metricGroups)이 반복된다. -->
    <div
      v-else
      class="drawing-widget__content"
      :class="{ 'drawing-widget__content--units': detail.units }"
    >
      <Typography v-if="detail.units?.length === 0" variant="body-xs-m">
        등록된 유닛이 없습니다.
      </Typography>
      <div v-if="detail.stats.length > 0" class="drawing-widget__stats">
        <div v-for="item in detail.stats" :key="item.label" class="drawing-widget__stat-item">
          <Typography variant="body-xs-m" color="var(--color-neutral-gray-500)" line-height="1">
            {{ item.label }}
          </Typography>
          <Typography variant="label-lg-sb" color="var(--color-neutral-black)" line-height="1">
            {{ item.value }}
          </Typography>
        </div>
      </div>

      <!-- 항목(진단타입 등) 자체가 없을 때만 안내 문구를 보여준다. -->
      <Typography
        v-if="!hasMetrics && detail.units?.length !== 0"
        variant="body-xs-m"
        color="var(--color-neutral-gray-500)"
      >
        표시할 데이터가 없습니다.
      </Typography>
      <div v-if="hasMetrics" class="drawing-widget__metric-section">
        <div class="drawing-widget__view-controls">
          <div class="drawing-widget__view-button-group">
            <AppButton
              class="drawing-widget__view-button"
              variant="text"
              size="xs"
              icon
              :width="24"
              aria-label="리스트 보기"
              :aria-pressed="displayViewMode === 'list'"
              @click="selectViewMode('list')"
            >
              <Icon name="list_alt" :size="24" :color="getViewIconColor('list')" />
            </AppButton>
            <!-- 값이 전부 0이면 막대가 의미 없으므로 그래프 보기와 자동 전환은 비활성화하고 리스트로 고정한다. -->
            <AppButton
              class="drawing-widget__view-button"
              variant="text"
              size="xs"
              icon
              :width="24"
              aria-label="그래프 보기"
              :aria-pressed="displayViewMode === 'graph'"
              :disabled="!hasMetricData"
              @click="selectViewMode('graph')"
            >
              <Icon name="insert_chart" :size="24" :color="getViewIconColor('graph')" />
            </AppButton>
            <span class="drawing-widget__control-dot" aria-hidden="true" />
            <AppButton
              class="drawing-widget__view-button"
              variant="text"
              size="xs"
              icon
              :width="24"
              :aria-label="showAutoPlaying ? '자동 전환 정지' : '자동 전환 재생'"
              :aria-pressed="showAutoPlaying"
              :disabled="!hasMetricData"
              @click="toggleAutoPlay"
            >
              <Icon
                :name="showAutoPlaying ? 'pause_circle' : 'play_circle'"
                :size="24"
                :color="
                  hasMetricData ? 'var(--color-primary-500)' : 'var(--color-neutral-gray-300)'
                "
              />
            </AppButton>
          </div>
          <div v-show="displayViewMode === 'list'" class="drawing-widget__legend">
            <Typography
              v-for="status in metricStatusDefinitions"
              :key="status.key"
              class="drawing-widget__legend-label"
              variant="body-xs-m"
              :color="getSegmentColor(status.key)"
              line-height="1"
              nowrap
            >
              {{ status.label }}
            </Typography>
          </div>
        </div>

        <div
          class="drawing-widget__list-view drawing-widget__view"
          :class="{ 'drawing-widget__view--hidden': displayViewMode !== 'list' }"
        >
          <template v-for="(group, groupIndex) in visibleMetricGroups" :key="group.id">
            <AppDivider v-if="groupIndex > 0" />
            <Typography v-if="group.name" variant="body-md-b">{{ group.name }}</Typography>
            <div v-for="metric in group.metrics" :key="metric.id" class="drawing-widget__list-row">
              <Typography
                class="drawing-widget__list-name"
                variant="label-lg-sb"
                color="var(--color-neutral-black)"
                line-height="20px"
              >
                {{ metric.name }}
              </Typography>
              <div class="drawing-widget__list-metrics">
                <div
                  v-for="status in metricStatusDefinitions"
                  :key="status.key"
                  class="drawing-widget__list-metric"
                >
                  <Typography
                    variant="label-lg-m"
                    :color="getSegmentColor(status.key)"
                    line-height="20px"
                    nowrap
                  >
                    {{ getMetricStatusValue(metric.segments, status.key) }}
                  </Typography>
                  <AppChip
                    class="drawing-widget__list-rate"
                    :variant="status.key"
                    :label="getMetricStatusRate(metric.segments, status.key)"
                  />
                </div>
              </div>
            </div>
          </template>
        </div>

        <div
          class="drawing-widget__metric-list drawing-widget__view"
          :class="{ 'drawing-widget__view--hidden': displayViewMode !== 'graph' }"
        >
          <template v-for="(group, groupIndex) in visibleMetricGroups" :key="group.id">
            <AppDivider v-if="groupIndex > 0" />
            <Typography v-if="group.name" variant="body-md-b">{{ group.name }}</Typography>
            <div v-for="metric in group.metrics" :key="metric.id" class="drawing-widget__metric">
              <Typography
                class="drawing-widget__metric-name"
                variant="label-lg-sb"
                color="var(--color-neutral-black)"
                line-height="20px"
              >
                {{ metric.name }}
              </Typography>
              <div class="drawing-widget__metric-graph">
                <div class="drawing-widget__metric-values">
                  <Typography
                    v-for="label in getMetricValueLabels(metric.segments)"
                    :key="`${metric.id}-${label.status}`"
                    variant="body-xs-b"
                    :color="getSegmentColor(label.status)"
                    class="drawing-widget__metric-value"
                    :style="{ left: `${label.position}%` }"
                  >
                    {{ label.value }}
                  </Typography>
                </div>
                <div class="drawing-widget__metric-bar">
                  <span
                    v-for="segment in metric.segments"
                    :key="`${metric.id}-${segment.status}-bar`"
                    class="drawing-widget__metric-segment"
                    :style="{
                      flexGrow: segment.value,
                      backgroundColor: getSegmentColor(segment.status),
                    }"
                  />
                </div>
                <div class="drawing-widget__metric-axis">
                  <Typography
                    v-for="tick in axisTicks"
                    :key="tick"
                    variant="body-xs-m"
                    color="var(--color-neutral-gray-500)"
                    line-height="1"
                  >
                    {{ tick }}
                  </Typography>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDraggable } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { AppButton, AppChip, AppDivider, Icon, Typography } from '@/components/app'
import type { HealthStatus } from '@/constants/healthStatus'
import { healthStatusColors } from '@/constants/healthStatus'

import type { DrawingStationMetricSegment, DrawingWidgetDetail } from './types'

type DrawingWidgetViewMode = 'list' | 'graph'
type MetricStatusKey = Extract<HealthStatus, 'normal' | 'warning' | 'alert' | 'offline'>

interface MetricValueLabel {
  value: number
  status: HealthStatus
  position: number
}

interface MetricStatusDefinition {
  key: MetricStatusKey
  label: string
}

const props = defineProps<{
  detail: DrawingWidgetDetail
  containerElement?: HTMLElement | null
}>()

const emit = defineEmits<{
  (event: 'close'): void
  (event: 'navigate'): void
}>()

const axisTicks = ['0', '20', '40', '60', '80', '100%']
const cardRef = ref<HTMLElement | null>(null)
const handleRef = ref<HTMLElement | null>(null)
const activeViewMode = ref<DrawingWidgetViewMode>('graph')
const containerElement = computed(() => props.containerElement ?? undefined)
const getSegmentColor = (status: HealthStatus) => healthStatusColors[status]

const metricGroups = computed(() =>
  props.detail.units
    ? props.detail.units.map((unit) => ({
        id: String(unit.id),
        name: unit.name,
        metrics: unit.metrics,
      }))
    : [{ id: 'all', name: '', metrics: props.detail.metrics }],
)

// 화면에 보여줄 항목: 상태 값이 하나도 없는(전부 0) 파라미터는 그래프·리스트 모두에서 빼고,
// 남은 파라미터가 없는 그룹(유닛)도 뺀다. (응답 건수는 초기화(init) 상태를 제외한 값이다)
const visibleMetricGroups = computed(() =>
  metricGroups.value
    .map((group) => ({
      ...group,
      metrics: group.metrics.filter((metric) =>
        metric.segments.some((segment) => segment.value > 0),
      ),
    }))
    .filter((group) => group.metrics.length > 0),
)

// 보여줄 항목이 하나라도 있는지. 없으면 그래프·리스트 영역 대신 안내 문구만 보여준다.
const hasMetrics = computed(() => visibleMetricGroups.value.length > 0)

// 누른 버튼이 초기화(수집 대기) 상태인지. 이때는 통계·그래프 없이 안내 문구만 보여준다.
const isInit = computed(() => props.detail.status === 'init')

// 막대로 그릴 값(0보다 큰 구간)이 하나라도 있는지. 없으면 그래프 보기는 숨기고 리스트만 보여준다.
const hasMetricData = computed(() =>
  metricGroups.value.some((group) =>
    group.metrics.some((metric) => metric.segments.some((segment) => segment.value > 0)),
  ),
)

// 화면에 실제로 보여줄 뷰. 그릴 값이 없으면 자동 전환 상태와 상관없이 리스트로 고정한다.
const displayViewMode = computed<DrawingWidgetViewMode>(() =>
  hasMetricData.value ? activeViewMode.value : 'list',
)

// 그릴 값이 없으면 자동 전환은 멈춘 것으로 보여준다(버튼도 비활성화).
const showAutoPlaying = computed(() => hasMetricData.value && isAutoPlaying.value)

const metricStatusDefinitions: MetricStatusDefinition[] = [
  {
    key: 'normal',
    label: 'Nor',
  },
  {
    key: 'warning',
    label: 'Warn',
  },
  {
    key: 'alert',
    label: 'Alert',
  },
  {
    key: 'offline',
    label: 'Off',
  },
]

const { x, y } = useDraggable(cardRef, {
  initialValue: {
    x: props.detail.initialX,
    y: props.detail.initialY,
  },
  handle: handleRef,
  containerElement,
  preventDefault: true,
})

const boundedPosition = computed(() => {
  const container = props.containerElement
  const card = cardRef.value

  if (!container || !card) {
    return {
      x: x.value,
      y: y.value,
    }
  }

  return {
    x: clamp(x.value, 0, Math.max(container.clientWidth - card.offsetWidth, 0)),
    y: clamp(y.value, 0, Math.max(container.clientHeight - card.offsetHeight, 0)),
  }
})

const boundedStyle = computed(() => ({
  left: `${boundedPosition.value.x}px`,
  top: `${boundedPosition.value.y}px`,
}))

watch(boundedPosition, (position) => {
  if (position.x !== x.value) {
    x.value = position.x
  }

  if (position.y !== y.value) {
    y.value = position.y
  }
})

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function getMetricValueLabels(segments: DrawingStationMetricSegment[]): MetricValueLabel[] {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  if (total <= 0) return []

  let accumulated = 0
  return (
    segments
      .map((segment) => {
        accumulated += segment.value
        return {
          value: segment.value,
          status: segment.status,
          position: clamp((accumulated / total) * 100, 0, 100),
        }
      })
      // 0건인 상태는 막대가 없는데 라벨만 앞 구간 끝(상태가 하나면 100%)에 겹쳐 찍히므로 뺀다.
      .filter((label) => label.value > 0)
  )
}

function getViewIconColor(viewMode: DrawingWidgetViewMode): string {
  return displayViewMode.value === viewMode
    ? 'var(--color-primary-500)'
    : 'var(--color-neutral-gray-300)'
}

// 자동 전환 재생: 리스트 ↔ 그래프 뷰를 일정 간격으로 토글한다.
const AUTO_PLAY_INTERVAL = 10000
const isAutoPlaying = ref(true)
let autoPlayTimer: ReturnType<typeof setInterval> | undefined

function stopAutoPlay(): void {
  if (autoPlayTimer !== undefined) {
    clearInterval(autoPlayTimer)
    autoPlayTimer = undefined
  }
  isAutoPlaying.value = false
}

function startAutoPlay(): void {
  stopAutoPlay()
  isAutoPlaying.value = true
  autoPlayTimer = setInterval(() => {
    activeViewMode.value = activeViewMode.value === 'list' ? 'graph' : 'list'
  }, AUTO_PLAY_INTERVAL)
}

function toggleAutoPlay(): void {
  if (isAutoPlaying.value) {
    stopAutoPlay()
  } else {
    startAutoPlay()
  }
}

// 사용자가 직접 뷰를 고르면 자동 전환은 멈춘다.
function selectViewMode(viewMode: DrawingWidgetViewMode): void {
  stopAutoPlay()
  activeViewMode.value = viewMode
}

// 위젯이 열릴 때 기본 재생 상태면 자동 전환을 시작한다.
onMounted(() => {
  if (isAutoPlaying.value) startAutoPlay()
})

onBeforeUnmount(stopAutoPlay)

function getMetricStatusValue(
  segments: DrawingStationMetricSegment[],
  status: MetricStatusKey,
): number {
  return segments.find((segment) => segment.status === status)?.value ?? 0
}

function getMetricStatusRate(
  segments: DrawingStationMetricSegment[],
  status: MetricStatusKey,
): string {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  if (total === 0) return '0%'

  return `${Math.round((getMetricStatusValue(segments, status) / total) * 100)}%`
}
</script>

<style scoped lang="scss">
// 도면 위젯 등장/사라짐 효과 (DrawingMap 의 <Transition name="drawing-widget">)
.drawing-widget-enter-active,
.drawing-widget-leave-active {
  transition:
    opacity 0.16s ease,
    transform 0.16s ease;
}

.drawing-widget-enter-from,
.drawing-widget-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

.drawing-widget {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 398px;
  padding: 8px;
  overflow: hidden;
  background-color: var(--color-neutral-white);
  border-radius: 8px;
  box-shadow: 0 0 10px rgb(0 0 0 / 20%);

  // TODO: 좌표 편집 화면이 생기면 도면 좌표/드래그 저장 로직 공통화 검토
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 24px;
    cursor: move;
    user-select: none;
  }

  &__close {
    flex: 0 0 auto;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  &__navigate {
    flex-shrink: 0;
    height: 24px;
    min-height: 24px;
  }

  // 초기화 안내: 기존 본문 영역과 같은 배경·테두리로 가운데 정렬
  &__init {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 24px 12px;
    text-align: center;
    background-color: var(--color-secondary-navy-200);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__content {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
    padding: 8px 12px 16px 8px;
    background-color: var(--color-secondary-navy-200);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;

    // 유닛이 많아지면 팝업이 길어지므로 본문만 스크롤한다.
    &--units {
      max-height: 360px;
      overflow-y: auto;
    }
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0;
    width: 100%;
    padding: 8px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-border);
    border-radius: 6px;
  }

  &__stat-item {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
    padding: 0 8px;
    white-space: nowrap;

    &:not(:nth-child(3n)) {
      border-right: 1px solid var(--color-neutral-gray-150);
    }

    &:nth-child(n + 4) {
      padding-top: 8px;
      margin-top: 8px;
      border-top: 1px solid var(--color-neutral-gray-150);
    }
  }

  &__metric-section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto;
    width: 100%;
  }

  // 리스트/그래프 뷰를 같은 grid 셀에 겹쳐 둔다. 높이는 둘 중 큰 쪽으로 고정되어
  // 전환 시 reflow(크기 점프)가 없고, 보이는 뷰만 opacity 로 표시한다.
  &__view {
    grid-row: 2;
    grid-column: 1;
    transition: opacity 0.18s ease;
  }

  &__view--hidden {
    opacity: 0;
    pointer-events: none;
  }

  &__view-controls {
    display: flex;
    align-items: center;
    justify-content: space-between;
    align-self: stretch;
    gap: 12px;
    width: 100%;
    padding-right: 6px;
    margin-bottom: 14px;
  }

  &__view-button-group {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 2px 4px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-border);
    border-radius: 4px;
  }

  &__view-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 24px;
    height: 24px;
    padding: 0;
    color: inherit;
    background: transparent;
    border: 0;
  }

  &__control-dot {
    flex: 0 0 auto;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-300);
    border-radius: 50%;
  }

  &__legend {
    display: grid;
    grid-template-columns: repeat(4, 45px);
    align-items: center;
    gap: 16px;
    flex: 0 0 auto;
  }

  &__legend-label {
    text-align: center;
  }

  &__list-view {
    display: flex;
    flex-direction: column;
    gap: 16px;
    align-self: flex-end;
    width: 360px;
  }

  &__list-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 32px;
    width: 100%;
    padding: 6px 6px 6px 0;
  }

  &__list-name {
    padding: 4px 8px;
  }

  &__list-metrics {
    display: grid;
    grid-template-columns: repeat(4, 45px);
    align-items: center;
    gap: 16px;
    flex: 0 0 auto;
  }

  &__list-metric {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 0;
  }

  &__list-rate {
    min-width: 45px;
    padding: 2px 8px;
    border-color: var(--app-chip-background-color);
  }

  &__metric-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
  }

  &__metric {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 236px;
    align-items: center;
    min-width: 280px;
  }

  &__metric-name {
    padding: 4px 8px;
  }

  &__metric-graph {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  &__metric-values {
    position: relative;
    height: 14px;
    width: 100%;
  }

  &__metric-value {
    position: absolute;
    top: 0;
    text-align: right;
    white-space: nowrap;
    transform: translateX(-50%);
  }

  &__metric-bar {
    display: flex;
    width: 100%;
    height: 20px;
    overflow: hidden;
    border-radius: 4px;
  }

  &__metric-segment {
    display: block;
    min-width: 0;
  }

  &__metric-axis {
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding-top: 4px;
  }
}
</style>
