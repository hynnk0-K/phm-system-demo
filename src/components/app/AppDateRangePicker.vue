<template>
  <!-- Element 네이티브 range 피커(단일 입력 + 확인 버튼). range는 확정 시점에만 값이 커밋된다. -->
  <div
    class="app-date-range-picker app-date-range-picker--native"
    :class="[`app-date-range-picker--${size}`, { 'app-date-range-picker--with-label': startLabel }]"
    :style="nativeFieldStyle"
  >
    <span v-if="startLabel" class="app-date-range-picker__label">{{ startLabel }}</span>
    <el-date-picker
      class="app-date-range-picker__native-field"
      :model-value="innerValue"
      :type="nativeType"
      :range-separator="separator"
      :start-placeholder="startPlaceholder"
      :end-placeholder="endPlaceholder"
      :disabled="disabled"
      :clearable="clearable"
      :teleported="teleported"
      :format="resolvedFormat"
      :value-format="resolvedValueFormat"
      @update:model-value="handleInnerUpdate"
      @change="handleConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

type AppDateRangePickerSize = 'md' | 'sm'
type AppDateRangePickerType = 'date' | 'datetime'
export type AppDateRangeValue = [string | undefined, string | undefined]

interface AppDateRangePickerProps {
  modelValue?: AppDateRangeValue
  startLabel?: string
  size?: AppDateRangePickerSize
  type?: AppDateRangePickerType
  startPlaceholder?: string
  endPlaceholder?: string
  disabled?: boolean
  clearable?: boolean
  // 미지정 시 type별 기본 폭(date 260 / datetime 432)을 사용한다.
  width?: number | string
  teleported?: boolean
  format?: string
  valueFormat?: string
  error?: boolean
  separator?: string
}

const props = withDefaults(defineProps<AppDateRangePickerProps>(), {
  modelValue: () => [undefined, undefined],
  startLabel: '기간',
  size: 'md',
  type: 'date',
  startPlaceholder: '시작일',
  endPlaceholder: '종료일',
  disabled: false,
  clearable: true,
  width: undefined,
  teleported: true,
  // 미지정 시 type(date/datetime)에 맞는 기본 포맷을 쓰도록 비워둔다.
  format: undefined,
  valueFormat: undefined,
  error: false,
  separator: '~',
})

const emit = defineEmits<{
  'update:modelValue': [value: AppDateRangeValue]
}>()

const nativeType = computed(() => (props.type === 'datetime' ? 'datetimerange' : 'daterange'))

// AppDatePicker와 동일한 기본 포맷(점 구분)으로 맞춘다.
const defaultFormat = computed(() =>
  props.type === 'datetime' ? 'YYYY.MM.DD HH:mm:ss' : 'YYYY.MM.DD',
)
const resolvedFormat = computed(() => props.format ?? defaultFormat.value)
const resolvedValueFormat = computed(() => props.valueFormat ?? defaultFormat.value)

// 둘 다 채워졌을 때만 Element에 배열을 넘긴다(빈 값은 placeholder 노출).
function toNative(value: AppDateRangeValue): [string, string] | null {
  const [start, end] = value
  return start && end ? [start, end] : null
}

// 내부 draft. 패널에서 시간/날짜를 바꾸면 여기만 갱신되고(중간 호출 없음),
// 확인(또는 date 범위 확정) 시 change에서만 부모로 커밋한다.
const innerValue = ref<[string, string] | null>(toNative(props.modelValue))

// 부모 값이 외부에서 바뀌면(초기화 등) draft를 동기화한다.
watch(
  () => props.modelValue,
  (value) => {
    innerValue.value = toNative(value)
  },
)

const nativeFieldStyle = computed(() => {
  const fallback = props.type === 'datetime' ? 432 : 260
  const width = props.width ?? fallback
  return { width: typeof width === 'number' ? `${width}px` : width }
})

function handleInnerUpdate(value: [string, string] | null): void {
  innerValue.value = value
}

function handleConfirm(value: [string, string] | null): void {
  emit('update:modelValue', value ? [value[0], value[1]] : [undefined, undefined])
}
</script>

<style scoped lang="scss">
.app-date-range-picker {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-width: 0;

  &--md {
    --el-component-size: 32px;
  }

  // 떠 있는 '기간' 라벨
  &__label {
    position: absolute;
    top: 0;
    left: 8px;
    z-index: 1;
    padding: 0 2px;
    transform: translateY(-50%);
    background-color: var(--color-neutral-white);
    border-radius: 4px;
    color: var(--color-neutral-gray-600);
    pointer-events: none;
    white-space: nowrap;
    line-height: 1;
    @include typography('body-xs-r');
  }

  :deep(.el-date-editor) {
    width: 100%;
    height: 32px;
    padding: 0 8px;
    background: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
    box-shadow: none;
    transition: border-color 0.18s ease;
  }

  :deep(.el-date-editor.is-active),
  :deep(.el-date-editor:hover) {
    border-color: var(--color-primary-500);
    box-shadow: none;
  }

  // 좌측 기본 prefix 아이콘 제거(라벨과 겹침 방지)
  :deep(.el-input__prefix) {
    display: none;
  }

  :deep(.el-range-input) {
    color: var(--color-neutral-gray-700);
    background: transparent;
    @include typography('body-md-m');
  }

  :deep(.el-range-input::placeholder) {
    color: var(--color-neutral-gray-500);
  }

  :deep(.el-range-separator) {
    color: var(--color-neutral-gray-600);
  }
}
</style>
