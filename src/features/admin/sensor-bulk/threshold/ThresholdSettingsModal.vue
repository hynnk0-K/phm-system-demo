<template>
  <AppModal
    :model-value="modelValue"
    title="임계치 설정"
    width="956px"
    :cancel-disabled="saving"
    :close-on-click-modal="!saving"
    cancel-label="취소"
    confirm-label="저장"
    :loading="saving"
    @confirm="handleConfirm"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="threshold-settings">
      <div class="threshold-settings__subtitle">
        <span class="threshold-settings__type-code">{{ row?.diagTypeCode || '-' }}</span>
        <span class="threshold-settings__dot" aria-hidden="true" />
        <span class="threshold-settings__name">{{ displayName }}</span>
      </div>

      <RangeThresholdEditor
        :model-value="rangeDraft"
        :mode="rangeMode"
        @update:model-value="updateRangeDraft"
      />
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'

import { AppModal } from '@/components/app'
import { useLocalizedName } from '@/composables/useLocalizedName'

import RangeThresholdEditor, {
  type RangeThresholdDraft,
  type RangeThresholdMode,
} from './RangeThresholdEditor.vue'

export interface ThresholdSettingsRow {
  diagTypeCode: string
  nameKo: string
  nameEn: string
  judgeType: string
  thresholdWarningMin: string
  thresholdWarningMax: string
  thresholdNormalMin: string
  thresholdNormalMax: string
  thresholdAlertMin: string
  thresholdAlertMax: string
}

export interface ThresholdSettingsValue {
  thresholdWarningMin: string
  thresholdWarningMax: string
  thresholdNormalMin: string
  thresholdNormalMax: string
  thresholdAlertMin: string
  thresholdAlertMax: string
}

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    row: ThresholdSettingsRow | null
    saving?: boolean
  }>(),
  {
    saving: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  apply: [value: ThresholdSettingsValue]
}>()

const { localizedName } = useLocalizedName()

const displayName = computed(() => localizedName(props.row))

const rangeDraft = reactive<RangeThresholdDraft>({
  normalMin: '',
  normalMax: '',
  warningMin: '',
  warningMax: '',
  alertMin: '',
  alertMax: '',
})

// editor 레이아웃 분기: RANGE / RANGE_INV
const rangeMode = computed<RangeThresholdMode>(() => {
  const jt = (props.row?.judgeType ?? '').trim().toUpperCase()
  return jt === 'RANGE_INV' ? 'RANGE_INV' : 'RANGE'
})

watch(
  [() => props.modelValue, () => props.row],
  ([isOpen, row]) => {
    if (!isOpen || !row) return
    syncRangeDraft(row)
  },
  { immediate: true },
)

// backend → editor 디코딩. draft 키가 백엔드 임계치 필드와 1:1이라 직접 매핑한다.
function syncRangeDraft(row: ThresholdSettingsRow): void {
  rangeDraft.normalMin = row.thresholdNormalMin
  rangeDraft.normalMax = row.thresholdNormalMax
  rangeDraft.warningMin = row.thresholdWarningMin
  rangeDraft.warningMax = row.thresholdWarningMax
  rangeDraft.alertMin = row.thresholdAlertMin
  rangeDraft.alertMax = row.thresholdAlertMax
}

function updateRangeDraft(value: RangeThresholdDraft): void {
  Object.assign(rangeDraft, value)
}

// editor draft → backend 6필드 인코딩.
function handleConfirm(): void {
  const jt = (props.row?.judgeType ?? '').trim().toUpperCase()
  if (jt === 'RANGE_INV') {
    // 대칭 5구간(양 끝 alert). 6필드 직접 매핑.
    emit('apply', {
      thresholdNormalMin: rangeDraft.normalMin,
      thresholdNormalMax: rangeDraft.normalMax,
      thresholdWarningMin: rangeDraft.warningMin,
      thresholdWarningMax: rangeDraft.warningMax,
      thresholdAlertMin: rangeDraft.alertMin,
      thresholdAlertMax: rangeDraft.alertMax,
    })
  } else {
    // RANGE: 단방향 3구간(normal→warning→alert). 화면엔 4개만 입력하고
    // 숨은 normalMax·alertMin은 인접 경계를 공유한다.
    emit('apply', {
      thresholdNormalMin: rangeDraft.normalMin,
      thresholdNormalMax: rangeDraft.warningMin,
      thresholdWarningMin: rangeDraft.warningMin,
      thresholdWarningMax: rangeDraft.warningMax,
      thresholdAlertMin: rangeDraft.warningMax,
      thresholdAlertMax: rangeDraft.alertMax,
    })
  }
}
</script>

<style scoped lang="scss">
.threshold-settings {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.threshold-settings__subtitle {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 16px;
}

.threshold-settings__type-code {
  color: var(--color-neutral-gray-900);
  @include typography('label-lg-b');
}

.threshold-settings__dot {
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background-color: var(--color-neutral-gray-900);
}

.threshold-settings__name {
  color: var(--color-system-info-500);
  @include typography('label-lg-m');
}
</style>
