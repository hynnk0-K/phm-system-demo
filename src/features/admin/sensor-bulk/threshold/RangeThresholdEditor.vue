<template>
  <div class="range-threshold">
    <div
      class="range-threshold__bar"
      :class="`range-threshold__bar--${segments.length}`"
      aria-hidden="true"
    >
      <div
        v-for="(seg, i) in segments"
        :key="`${seg}-${i}`"
        class="range-threshold__segment"
        :class="`range-threshold__segment--${seg}`"
      >
        {{ segmentLabel(seg) }}
      </div>
    </div>

    <div class="range-threshold__fields" :class="`range-threshold__fields--${fields.length}`">
      <label v-for="field in fields" :key="field.key" class="range-threshold__field">
        <span class="range-threshold__marker" aria-hidden="true" />
        <AppInput
          :model-value="modelValue[field.key]"
          type="number"
          size="sm"
          width="80px"
          @update:model-value="(value) => updateField(field.key, value)"
        />
        <span class="range-threshold__label">{{ field.label }}</span>
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppInput } from '@/components/app'

export type RangeThresholdKey =
  | 'normalMin'
  | 'normalMax'
  | 'warningMin'
  | 'warningMax'
  | 'alertMin'
  | 'alertMax'
export type RangeThresholdMode = 'RANGE' | 'RANGE_INV'

// 에디터 draft는 백엔드 임계치 6필드와 1:1로 대응한다.
export interface RangeThresholdDraft {
  normalMin: string
  normalMax: string
  warningMin: string
  warningMax: string
  alertMin: string
  alertMax: string
}

type SegmentType = 'alert' | 'warning' | 'normal'

interface RangeThresholdField {
  key: RangeThresholdKey
  label: string
}

const props = withDefaults(
  defineProps<{
    modelValue: RangeThresholdDraft
    mode?: RangeThresholdMode
  }>(),
  { mode: 'RANGE' },
)

const emit = defineEmits<{
  'update:modelValue': [value: RangeThresholdDraft]
}>()

// 좌→우 색띠 구성
const segments = computed<SegmentType[]>(() => {
  // 양 끝이 alert, 가운데가 normal (대칭 5구간)
  if (props.mode === 'RANGE_INV') return ['alert', 'warning', 'normal', 'warning', 'alert']
  // 단방향 3구간 (normal→warning→alert)
  return ['normal', 'warning', 'alert']
})

const fields = computed<RangeThresholdField[]>(() => {
  if (props.mode === 'RANGE_INV') {
    return [
      { key: 'alertMin', label: 'Alert Minimum' },
      { key: 'warningMin', label: 'Warning Minimum' },
      { key: 'normalMin', label: 'Normal Minimum' },
      { key: 'normalMax', label: 'Normal Maximum' },
      { key: 'warningMax', label: 'Warning Maximum' },
      { key: 'alertMax', label: 'Alert Maximum' },
    ]
  }
  // RANGE: normalMax(=warningMin), alertMin(=warningMax)는 경계 공유라 숨긴다.
  return [
    { key: 'normalMin', label: 'Normal Minimum' },
    { key: 'warningMin', label: 'Warning Minimum' },
    { key: 'warningMax', label: 'Warning Maximum' },
    { key: 'alertMax', label: 'Alert Maximum' },
  ]
})

function segmentLabel(seg: SegmentType): string {
  return seg === 'alert' ? 'Alert' : seg === 'warning' ? 'Warning' : 'Normal'
}

function updateField(field: RangeThresholdKey, value: string): void {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value,
  })
}
</script>

<style scoped lang="scss">
.range-threshold {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 16px;
  width: 100%;
  min-height: 137px;
  padding: 16px 16px 24px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
}

.range-threshold__bar {
  display: grid;
  // 입력(fields)은 full-width 유지하고 바만 좌우 40px씩 인셋
  width: calc(100% - 80px);
  overflow: hidden;
  border-radius: 16px;

  &--3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  &--5 {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
}

.range-threshold__segment {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  height: 32px;
  padding: 10px;
  line-height: 1;
  @include typography('body-md-b');

  &--alert {
    background-color: var(--color-system-red-100);
    color: var(--color-system-red-500);
  }

  &--warning {
    background-color: var(--color-system-warning-100);
    color: var(--color-system-warning-500);
  }

  &--normal {
    background-color: var(--color-system-success-100);
    color: var(--color-system-success-500);
  }
}

.range-threshold__fields {
  display: flex;
  justify-content: space-between;
  width: 100%;
}

.range-threshold__field {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 80px;
  min-width: 0;
}

.range-threshold__marker {
  position: relative;
  width: 1px;
  height: 16px;
  background-color: var(--color-border);

  &::after {
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 5px;
    height: 5px;
    transform: translateX(-50%) rotate(45deg);
    border-right: 1px solid var(--color-border);
    border-bottom: 1px solid var(--color-border);
    content: '';
  }
}

.range-threshold__label {
  color: var(--color-neutral-gray-500);
  line-height: 1;
  white-space: nowrap;
  @include typography('body-xs-m');
}
</style>
