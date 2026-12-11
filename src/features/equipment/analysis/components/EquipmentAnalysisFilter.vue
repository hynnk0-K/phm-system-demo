<template>
  <FilterBar class="analysis-filter" resettable @reset="emit('reset')" @search="emit('search')">
    <MapNodeCascadeSelects
      station-label="호기"
      :filters="filters"
      include-equipment
      include-unit
      hide-unit
      require-parent-selection
      :equipment-width="1040"
      @update-filter="(key, value) => emit('update-filter', key, value)"
      @update-equipment="handleEquipmentChange"
    >
      <!-- 기간은 서브라인과 스테이션 사이에 둔다. (샵/메인라인/서브라인/기간 → 스테이션/설비명 순) -->
      <template #after-subline>
        <AppDateRangePicker
          :model-value="[filters.periodStart, filters.periodEnd]"
          :start-label="periodCompareOn ? '기간1' : '기간'"
          type="datetime"
          @update:model-value="handlePeriodChange"
        />

        <!-- 기간비교는 설비를 하나만 골랐을 때만 쓸 수 있다. (기간 A/B 로 구분해 보여주는 방식이라) -->
        <div v-if="periodCompareAvailable" class="analysis-filter__period-compare">
          <Typography variant="label-lg-m" color="var(--color-neutral-gray-700)" nowrap>
            기간비교
          </Typography>
          <AppSwitch
            :model-value="periodCompareOn"
            aria-label="기간비교"
            @update:model-value="handlePeriodCompareToggle"
          />
        </div>

        <AppDateRangePicker
          v-if="periodCompareAvailable && periodCompareOn"
          :model-value="[filters.comparePeriodStart, filters.comparePeriodEnd]"
          start-label="기간2"
          type="datetime"
          @update:model-value="handleComparePeriodChange"
        />
      </template>
    </MapNodeCascadeSelects>

    <!-- 진단타입 셀렉트는 선택한 설비 수만큼 생긴다. 트리는 설비 > 진단타입 > 태그.
         최대 4개 높이까지만 보이고, 그 이상(최대 8개) 선택 시 이 안에서 스크롤한다. -->
    <div v-if="equipments.length > 0" class="analysis-filter__diag-list">
      <div
        v-for="equipment in equipments"
        :key="equipment.equipmentId"
        class="analysis-filter__diag-row"
      >
        <!-- ⊖: 이 설비를 선택에서 제외. equipmentId만 갱신하면 페이지 watch가 진단타입도 정리한다. -->
        <button
          type="button"
          class="analysis-filter__diag-remove"
          :aria-label="`${equipment.equipmentName} 제외`"
          @click="handleRemoveEquipment(equipment)"
        >
          <Icon name="do_not_disturb_on" :size="20" color="var(--color-primary-500)" />
        </button>
        <Typography
          class="analysis-filter__diag-equipment"
          variant="label-lg-m"
          color="var(--color-neutral-gray-700)"
          nowrap
        >
          {{ equipment.equipmentName }}
        </Typography>
        <AppTreeSelect
          class="analysis-filter__diag-select"
          :model-value="selectedSensorIds[equipment.equipmentId] ?? []"
          :data="equipment.nodes"
          :label="`진단타입 (${equipment.equipmentName})`"
          full-width
          tag-with-parent
          multiple
          leaf-only
          :searchable="false"
          placeholder="검색"
          empty-text="진단타입이 없습니다."
          @update:model-value="(value) => handleSensorChange(equipment, value)"
        />
      </div>
    </div>

    <!-- FilterBar 기본 액션(초기화/조회)을 이 화면에서만 오버라이드해 도움말 버튼을 앞에 둔다. -->
    <template #actions>
      <button
        type="button"
        class="analysis-filter__help"
        aria-label="차트 설정 도움말"
        @click="helpOpen = true"
      >
        <Icon name="help" :size="20" color="var(--color-neutral-gray-500)" />
      </button>
      <AppButton size="sm" variant="line" tone="primary" @click="emit('reset')">초기화</AppButton>
      <AppButton class="analysis-filter__search-button" size="sm" @click="emit('search')">
        <span class="analysis-filter__search-content">
          조회
          <Icon name="search" :size="16" color="currentColor" />
        </span>
      </AppButton>
    </template>
  </FilterBar>

  <ChartHelpModal v-model="helpOpen" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import {
  AppButton,
  AppDateRangePicker,
  AppSwitch,
  AppTreeSelect,
  Icon,
  Typography,
} from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'
import { FilterBar, MapNodeCascadeSelects } from '@/components/common/filter'
import { toFilterIds, toMultiFilterValue } from '@/utils/convert'
import { toast } from '@/utils/toast'

import type { SensorTreeEquipment } from '../composables/useSensorTree'
import type { AnalysisFilterKey } from '../types'
import ChartHelpModal from './ChartHelpModal.vue'

const props = defineProps<{
  filters: Record<AnalysisFilterKey, string>
  equipments: SensorTreeEquipment[]
}>()

// 설비와 진단타입(데이터)의 최대 선택 수. 진단타입은 설비를 합친 전체 기준이다.
// 기간비교는 데이터 하나가 기간 1·2 두 줄로 그려져 조회량이 두 배라 4개, 아니면 8개(설계 기준).
const MAX_SELECTION = 8
const MAX_SELECTION_PERIOD_COMPARE = 4

// 설비가 하나일 때만 기간비교를 노출한다. 여러 설비는 이미 설비로 구분해 보여주고 있어서
// 기간(A/B)까지 더하면 한 차트에서 구분이 겹친다.
const periodCompareAvailable = computed(() => props.equipments.length === 1)
const periodCompareOn = computed(() => props.filters.periodCompare === 'true')
const maxSelection = computed(() =>
  periodCompareOn.value ? MAX_SELECTION_PERIOD_COMPARE : MAX_SELECTION,
)

// 기간비교를 켤 때 이미 4개를 넘게 골랐으면 켜지 않고 안내한다. (골라둔 데이터를 임의로 지우지 않는다)
function handlePeriodCompareToggle(checked: boolean): void {
  if (checked && toFilterIds(props.filters.sensorIds).length > MAX_SELECTION_PERIOD_COMPARE) {
    toast.warning(
      `기간비교는 진단타입을 최대 ${MAX_SELECTION_PERIOD_COMPARE}개까지 선택했을 때 사용할 수 있습니다.`,
    )
    return
  }

  emit('update-filter', 'periodCompare', checked ? 'true' : '')
}

const helpOpen = ref(false)

const emit = defineEmits<{
  reset: []
  search: []
  'update-filter': [key: AnalysisFilterKey, value: string]
}>()

// 선택값은 filters.sensorIds 하나에 모아두고, 셀렉트마다 자기 설비 몫만 잘라서 보여준다.
// 필터가 바뀔 때마다 CSV 를 다시 파싱하지 않도록 설비별로 한 번만 나눠 둔다.
const selectedSensorIds = computed<Record<number, number[]>>(() => {
  const selected = new Set(toFilterIds(props.filters.sensorIds))

  return Object.fromEntries(
    props.equipments.map((equipment) => [
      equipment.equipmentId,
      equipment.sensorIds.filter((id) => selected.has(id)),
    ]),
  )
})

function handleEquipmentChange(value: string): void {
  if (toFilterIds(value).length > maxSelection.value) {
    toast.warning(`설비는 최대 ${maxSelection.value}개까지 선택할 수 있습니다.`)
    return
  }

  emit('update-filter', 'equipmentId', value)
}

// ⊖ 버튼: 설비 하나를 선택에서 제외. sensorIds는 부모(page)의 equipments watch가 정리한다.
function handleRemoveEquipment(equipment: SensorTreeEquipment): void {
  const next = toFilterIds(props.filters.equipmentId).filter((id) => id !== equipment.equipmentId)
  emit('update-filter', 'equipmentId', toMultiFilterValue(next))
}

function handleSensorChange(
  equipment: SensorTreeEquipment,
  value: string | number | (string | number)[] | undefined,
): void {
  const others = toFilterIds(props.filters.sensorIds).filter(
    (id) => !equipment.sensorIds.includes(id),
  )

  const selected = Array.isArray(value) ? value : []

  // 제한은 셀렉트 하나가 아니라 모든 설비를 합친 전체 선택 기준이다.
  if (others.length + selected.length > maxSelection.value) {
    toast.warning(
      periodCompareOn.value
        ? `기간비교 중에는 진단타입을 최대 ${maxSelection.value}개까지 선택할 수 있습니다.`
        : `진단타입은 최대 ${maxSelection.value}개까지 선택할 수 있습니다.`,
    )
    return
  }

  emit('update-filter', 'sensorIds', toMultiFilterValue([...others, ...selected]))
}

// range 피커 값을 시작/종료 두 필터 키로 나눠 전달한다. (filters는 부모 소유 → emit)
function handlePeriodChange(value: AppDateRangeValue): void {
  emit('update-filter', 'periodStart', value[0] ?? '')
  emit('update-filter', 'periodEnd', value[1] ?? '')
}

function handleComparePeriodChange(value: AppDateRangeValue): void {
  emit('update-filter', 'comparePeriodStart', value[0] ?? '')
  emit('update-filter', 'comparePeriodEnd', value[1] ?? '')
}
</script>

<style scoped lang="scss">
.analysis-filter__period-compare {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 6px;
}

// 초기화 버튼 앞 도움말 아이콘
.analysis-filter__help {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
}

.analysis-filter__search-content {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.analysis-filter__search-button.app-button--sm {
  padding-inline: 8px;
}

// 진단타입 select 목록. 한 줄(full-width)씩 쌓이고, 최대 4개 높이만 보인 뒤 스크롤한다.
.analysis-filter__diag-list {
  display: flex;
  flex-direction: column;
  flex: 1 1 100%;
  gap: 12px;
  width: 100%;
  min-width: 0;
  // 정확히 4행 높이로 고정
  // 행=el-select 34px, gap=12px. 행 높이 바뀌면 이 계산만 조정.
  max-height: calc(34px * 4 + 12px * 3); // = 148px
  overflow-y: auto;
  // 스크롤바가 select 테두리를 가리지 않도록 여백
  padding: 8px 4px 0 0;
}

// ⊖ 아이콘 + 설비명 + 진단타입 select 한 줄
.analysis-filter__diag-row {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  min-width: 0;
}

.analysis-filter__diag-remove {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
}

// 설비명 폭을 고정해 아래 select 들의 시작 위치를 맞춘다.
.analysis-filter__diag-equipment {
  flex: 0 0 176px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.analysis-filter__diag-select {
  flex: 1 1 auto;
  min-width: 0;
}
</style>
