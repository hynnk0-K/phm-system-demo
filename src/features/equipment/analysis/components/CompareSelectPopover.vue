<template>
  <AppPopover placement="bottom-end" trigger="click" popper-class="compare-select-popover">
    <div class="compare-select">
      <!-- 조회한 데이터를 설비별로 한 열씩 늘어놓는다. 열 안에서 진단타입 > 데이터 순. -->
      <div
        v-for="equipment in equipments"
        :key="equipment.equipmentName"
        class="compare-select__column"
      >
        <div class="compare-select__equipment">
          <Icon name="keyboard_arrow_down" :size="16" color="var(--color-neutral-gray-700)" />
          <Typography variant="label-md-r" color="var(--color-neutral-gray-700)" nowrap>
            {{ equipment.equipmentName }}
          </Typography>
        </div>

        <div
          v-for="group in equipment.groups"
          :key="group.diagTypeName"
          class="compare-select__group"
        >
          <div class="compare-select__diag-type">
            <Icon name="keyboard_arrow_down" :size="16" color="var(--color-neutral-gray-700)" />
            <Typography variant="label-md-r" color="var(--color-neutral-gray-700)" nowrap>
              {{ group.diagTypeName }}
            </Typography>
          </div>

          <button
            v-for="sensor in group.sensors"
            :key="sensor.sensorId"
            type="button"
            class="compare-select__sensor"
            :class="{ 'compare-select__sensor--checked': sensor.checked }"
            :disabled="sensor.fixed"
            :aria-pressed="sensor.checked"
            @click="handleToggle(sensor.sensorId)"
          >
            <AppCheckbox
              class="compare-select__checkbox"
              :model-value="sensor.checked"
              :disabled="sensor.fixed"
            />
            <Typography
              class="compare-select__sensor-label"
              :variant="sensor.checked ? 'label-md-m' : 'label-md-r'"
              :color="
                sensor.checked ? 'var(--color-neutral-gray-900)' : 'var(--color-neutral-gray-700)'
              "
              nowrap
            >
              {{ sensor.sensorName }}
            </Typography>
          </button>
        </div>
      </div>
    </div>

    <template #reference>
      <AppButton size="xs" variant="line" tone="primary">데이터비교</AppButton>
    </template>
  </AppPopover>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppButton, AppCheckbox, AppPopover, Icon, Typography } from '@/components/app'

import { type AnalysisChart, isVibrationChart } from '../composables/useAnalysisCharts'

interface CompareGroup {
  diagTypeName: string
  sensors: CompareSensor[]
}

interface CompareEquipment {
  equipmentName: string
  groups: CompareGroup[]
}

interface CompareSensor {
  sensorId: number
  sensorName: string
  checked: boolean
  // 이 카드의 대표 센서는 항상 포함되므로 해제할 수 없다.
  fixed: boolean
}

const props = defineProps<{
  // 이 팝오버를 연 카드
  chart: AnalysisChart
  // 조회된 전체 카드. 다른 카드의 데이터를 이 카드로 가져올 수 있다.
  charts: AnalysisChart[]
}>()

const emit = defineEmits<{
  change: [sensorIds: number[]]
}>()

// 겹쳐보기 대상은 "지금 조회된 데이터" 전체다. 설비 > 진단타입으로 묶어 보여준다.
const equipments = computed<CompareEquipment[]>(() => {
  const mergedIds = new Set(props.chart.series.map((item) => item.sensorId))
  const result: CompareEquipment[] = []

  props.charts
    // 진동은 차트 구성이 달라 겹칠 수 없다.
    .filter((chart) => !isVibrationChart(chart))
    .flatMap((chart) => chart.series)
    .forEach((series) => {
      let equipment = result.find((item) => item.equipmentName === series.equipmentName)
      if (!equipment) {
        equipment = { equipmentName: series.equipmentName, groups: [] }
        result.push(equipment)
      }

      let group = equipment.groups.find((item) => item.diagTypeName === series.diagTypeName)
      if (!group) {
        group = { diagTypeName: series.diagTypeName, sensors: [] }
        equipment.groups.push(group)
      }

      group.sensors.push({
        sensorId: series.sensorId,
        sensorName: series.sensorName,
        checked: mergedIds.has(series.sensorId),
        fixed: series.sensorId === props.chart.chartId,
      })
    })

  return result
})

function handleToggle(sensorId: number): void {
  const merged = props.chart.series
    .map((item) => item.sensorId)
    .filter((id) => id !== props.chart.chartId)

  const next = merged.includes(sensorId)
    ? merged.filter((id) => id !== sensorId)
    : [...merged, sensorId]

  emit('change', next)
}
</script>

<style scoped lang="scss">
/* AppPopover 기본값(max-width 336px, padding 8px)은 한 열짜리 목록 기준이라
   설비 수만큼 열이 늘어나는 이 팝오버에서는 잘린다. 여기서만 풀어준다. */
:global(.compare-select-popover.el-popper),
:global(.compare-select-popover.el-popper.is-light) {
  max-width: min(1080px, calc(100vw - 32px));
}

:global(.compare-select-popover.el-popover) {
  padding: 0;
}

.compare-select {
  display: flex;
  align-items: flex-start;
  padding: 16px 0;
  overflow-x: auto;

  // 라벨이 nowrap이라 고정 너비면 긴 데이터명이 잘린다. 최소 너비만 두고 글자만큼 늘어나게 하며,
  // 마지막 열도 팝오버 오른쪽 끝에 붙지 않도록 오른쪽 여백을 준다.
  &__column {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    min-width: 266px;
    padding-right: 16px;
  }

  &__equipment {
    display: flex;
    align-items: center;
    height: 24px;
    padding-left: 16px;
  }

  // 진단타입 아래 데이터들을 잇는 세로 가이드선 (접기 아이콘 중앙)
  &__group {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 4px;
    padding-left: 36px;

    &::before {
      position: absolute;
      top: 25px;
      bottom: 0;
      left: 45px;
      width: 1px;
      background-color: var(--color-border);
      content: '';
    }
  }

  &__diag-type {
    display: flex;
    align-items: center;
    height: 21px;
  }

  &__sensor {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 21px;
    margin-left: 20px;
    padding: 0 6px 0 0;
    background-color: transparent;
    border: 0;
    border-radius: 4px;
    cursor: pointer;

    &:disabled {
      cursor: default;
    }

    &:not(:disabled):hover {
      background-color: var(--color-neutral-gray-150);
    }

    &--checked {
      background-color: var(--color-primary-100);
    }
  }

  &__sensor-label {
    flex: 1 1 auto;
    min-width: 0;
    text-align: left;
  }

  // 토글은 행 클릭이 담당하므로 체크박스 자체는 클릭을 받지 않는다.
  &__checkbox {
    flex-shrink: 0;
    pointer-events: none;
  }
}
</style>
