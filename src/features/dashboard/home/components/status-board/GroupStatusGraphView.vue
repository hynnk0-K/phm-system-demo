<template>
  <div class="group-status-graph-view">
    <div v-for="item in items" :key="item.diagTypeCode ?? ''" class="group-status-graph-view__item">
      <div class="group-status-graph-view__info">
        <Typography
          variant="body-md-b"
          color="var(--color-neutral-gray-700)"
          line-height="1"
          nowrap
        >
          {{ getDiagTypeLabel(item.diagTypeCode ?? '') }}
        </Typography>
        <Typography
          variant="body-xs-m"
          color="var(--color-neutral-gray-700)"
          line-height="1"
          nowrap
        >
          가동율 : {{ formatRate(item.utilizationRate) }}
        </Typography>
      </div>
      <div class="group-status-graph-view__graph">
        <!-- 상태별 건수: 각 막대 구간 중앙 위에 표시 (0인 구간은 숨김) -->
        <div class="group-status-graph-view__values">
          <Typography
            v-for="segment in visibleSegments(item)"
            :key="segment.key"
            as="button"
            type="button"
            class="group-status-graph-view__value"
            :style="{ left: `${segment.center}%` }"
            variant="body-xs-b"
            :color="segment.color"
            line-height="1"
            @click="emit('select', { status: segment.status, diagTypeCode: item.diagTypeCode })"
          >
            {{ segment.count }}
          </Typography>
        </div>
        <!-- 정상·주의·경고·오프라인을 비율대로 이어 붙인 누적 막대 -->
        <div class="group-status-graph-view__track" aria-hidden="true">
          <span
            v-for="segment in barSegments(item)"
            :key="segment.key"
            class="group-status-graph-view__bar"
            :style="{ width: `${segment.width}%`, backgroundColor: segment.color }"
          />
        </div>
        <div class="group-status-graph-view__axis" aria-hidden="true">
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
  </div>
</template>

<script setup lang="ts">
import type { DiagTypeEquipmentCountResponse } from '@/apis/dashboard/dashboardApi'
import { Typography } from '@/components/app'
import { useDiagDataTypeOptions } from '@/composables/useDiagDataTypeOptions'
import type { HealthStatus } from '@/constants/healthStatus'

import { statusBoardColors } from './statusBoardColors'

type MetricKey = 'normalCount' | 'warningCount' | 'alertCount' | 'offlineCount'

interface SegmentDefinition {
  key: MetricKey
  status: HealthStatus
}

interface BarSegment {
  key: MetricKey
  status: HealthStatus
  color: string
  count: number
  width: number
  offset: number
  center: number
}

defineProps<{
  items: DiagTypeEquipmentCountResponse[]
}>()

const emit = defineEmits<{
  select: [payload: { status: HealthStatus; diagTypeCode?: string }]
}>()

const { getLabel: getDiagTypeLabel } = useDiagDataTypeOptions()

const axisTicks = ['0', '20', '40', '60', '80', '100%']

// 누적 막대 구간 정의 (정상 → 주의 → 경고 → 오프라인 순서로 이어 붙인다)
const segmentDefinitions: SegmentDefinition[] = [
  { key: 'normalCount', status: 'normal' },
  { key: 'warningCount', status: 'warning' },
  { key: 'alertCount', status: 'alert' },
  { key: 'offlineCount', status: 'offline' },
]

function formatRate(rate: number | undefined): string {
  return (rate ?? 0).toFixed(2)
}

// 각 상태 건수를 전체 대비 비율(width)과 누적 시작 위치(offset)로 환산
function computeSegments(item: DiagTypeEquipmentCountResponse): BarSegment[] {
  const total = item.totalCount ?? 0
  let offset = 0

  return segmentDefinitions.map((definition) => {
    const count = item[definition.key] ?? 0
    const width = total > 0 ? (count / total) * 100 : 0
    const segment: BarSegment = {
      key: definition.key,
      status: definition.status,
      color: statusBoardColors[definition.status],
      count,
      width,
      offset,
      center: offset + width / 2,
    }
    offset += width

    return segment
  })
}

function barSegments(item: DiagTypeEquipmentCountResponse): BarSegment[] {
  return computeSegments(item).filter((segment) => segment.width > 0)
}

function visibleSegments(item: DiagTypeEquipmentCountResponse): BarSegment[] {
  return computeSegments(item).filter((segment) => segment.count > 0)
}
</script>

<style scoped lang="scss">
.group-status-graph-view {
  box-sizing: border-box;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  width: 100%;

  &__item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    min-width: 0;
    padding: 10px 12px 10px 16px;
    border-right: 1px solid var(--color-neutral-gray-300);
    border-bottom: 1px solid var(--color-neutral-gray-300);
  }

  &__info {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding-top: 4px;
  }

  &__graph {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    width: 236px;
  }

  &__values {
    position: relative;
    width: 100%;
    height: 12px;
  }

  // 각 구간 건수: 해당 구간 중앙(center%)에 가운데 정렬로 배치
  &__value {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    white-space: nowrap;
    padding: 0;
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  &__track {
    display: flex;
    width: 100%;
    height: 8px;
    overflow: hidden;
    border-radius: 4px;
    background-color: var(--color-neutral-gray-300);
  }

  &__bar {
    height: 100%;
  }

  &__axis {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
}
</style>
