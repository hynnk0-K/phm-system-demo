<template>
  <AppModal
    class="order-judgement-modal-dialog"
    :model-value="modelValue"
    title="진성/가성 판단"
    width="640px"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="order-judgement-modal">
      <section class="order-judgement-modal__summary" aria-label="통지 정보">
        <div
          v-for="row in summaryRows"
          :key="row[0].label"
          class="order-judgement-modal__summary-row"
        >
          <div
            v-for="item in row"
            :key="item.label"
            class="order-judgement-modal__summary-item"
            :class="{ 'order-judgement-modal__summary-item--full': item.full }"
          >
            <Typography variant="body-xs-m" color="var(--color-neutral-gray-700)" line-height="1">
              {{ item.label }}
            </Typography>

            <div class="order-judgement-modal__summary-value">
              <AppChip v-if="item.type === 'alarmStatus'" :variant="alarmStatusVariant">
                {{ item.value }}
              </AppChip>
              <template v-else-if="item.type === 'threshold'">
                <Typography variant="label-md-m" color="var(--color-neutral-gray-900)">
                  {{ item.value }}
                </Typography>
                <span
                  class="order-judgement-modal__threshold-dot"
                  :style="{ backgroundColor: item.dot ? healthStatusColors[item.dot] : undefined }"
                  aria-hidden="true"
                />
              </template>
              <Typography
                v-else
                :variant="item.full ? 'body-md-m' : 'label-md-m'"
                color="var(--color-neutral-gray-900)"
                :line-height="item.full ? '17px' : undefined"
              >
                {{ item.value }}
              </Typography>
            </div>
          </div>
        </div>
      </section>

      <div class="order-judgement-modal__form">
        <FormField label="진성/가성여부" align="center" :label-width="72">
          <AppRadioGroup v-model="form.judgement" :options="judgementOptions" />
        </FormField>

        <FormField label="상세판단사유" full>
          <AppTextarea
            v-model="form.reason"
            class="order-judgement-modal__reason"
            placeholder="입력"
            full-width
            :rows="10"
          />
        </FormField>
      </div>
    </div>

    <template #footer="{ close }">
      <div class="order-judgement-modal__footer">
        <div class="order-judgement-modal__footer-right">
          <AppButton variant="line" size="md" @click="close">취소</AppButton>
          <AppButton size="md" @click="handleSubmit">확인</AppButton>
        </div>
      </div>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'

import { getNotiRequestInfo, type NotiRequestInfoResponse } from '@/apis/alarms/alarmsApi'
import { judgeErpNotiVerdict } from '@/apis/erpNotis/erpNotiApi'
import {
  AppButton,
  AppChip,
  AppModal,
  AppRadioGroup,
  AppTextarea,
  Typography,
} from '@/components/app'
import { FormField } from '@/components/common/form'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useLocalizedName } from '@/composables/useLocalizedName'
import { healthStatusColors, normalizeHealthStatus } from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'
import { optionalText } from '@/utils/convert'
import { formatDateTime } from '@/utils/date'
import { toast } from '@/utils/toast'

import type { EquipmentOrderHistoryRow } from '../types'

const props = defineProps<{
  modelValue: boolean
  order?: EquipmentOrderHistoryRow
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submitted: []
}>()

type SummaryItemType = 'text' | 'alarmStatus' | 'threshold'
type ThresholdDot = 'warning' | 'alert'

interface SummaryItem {
  label: string
  value: string
  type: SummaryItemType
  dot?: ThresholdDot
  full?: boolean
}

// 진성/가성여부 옵션 — 공통코드 VERDICT (코드값을 verdictCode로 그대로 전송)
const { options: judgementOptions } = useCodeOptions('VERDICT')

const form = reactive({
  judgement: '',
  reason: '',
})

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const { localizedName } = useLocalizedName()

// 요약 정보: 모달 열릴 때 원인 알람 ID로 GET /alarms/{alarmId}/noti-request-info 조회
const info = ref<NotiRequestInfoResponse>()

watch(
  () => [props.modelValue, props.order?.alarmId] as const,
  async ([open, alarmId]) => {
    if (!open) {
      form.judgement = ''
      form.reason = ''
      info.value = undefined
      return
    }
    if (alarmId == null) return
    info.value = await callApi(() => getNotiRequestInfo(alarmId), {
      errorToast: { text: '통지 정보를 불러오지 못했습니다.' },
    })
  },
  { immediate: true },
)

const alarmStatusVariant = computed(() =>
  normalizeHealthStatus(info.value?.alarmLevel ?? props.order?.alarmLevel),
)

const summaryRows = computed<SummaryItem[][]>(() => {
  const i = info.value
  return [
    [
      {
        label: '설비',
        value: displayValue(
          localizedName({ nameKo: i?.equipmentNameKo, nameEn: i?.equipmentNameEn }),
        ),
        type: 'text',
      },
      {
        label: '알람 상태',
        value: i?.alarmLevel ? getStatusLabel(normalizeHealthStatus(i.alarmLevel)) : '-',
        type: 'alarmStatus',
      },
    ],
    [
      {
        label: '알람발생항목',
        value: displayValue(localizedName({ nameKo: i?.targetName, nameEn: i?.targetNameEn })),
        type: 'text',
      },
      {
        label: '알람발생시간',
        value: displayValue(formatDateTime(i?.alarmIssuedAt)),
        type: 'text',
      },
    ],
    [
      { label: '측정값', value: displayValue(i?.targetValue), type: 'text' },
      {
        label: '경고 임계값',
        value: numberText(i?.thresholdAlertMin),
        type: 'threshold',
        dot: 'alert',
      },
    ],
    [
      {
        label: '주의 임계값',
        value: numberText(i?.thresholdWarningMin),
        type: 'threshold',
        dot: 'warning',
        full: true,
      },
    ],
    [
      {
        label: '통지내역',
        value: displayValue(props.order?.notiText),
        type: 'text',
        full: true,
      },
    ],
  ]
})

function displayValue(value: string | undefined): string {
  return value && value.length > 0 ? value : '-'
}

function numberText(value: number | undefined): string {
  return value == null ? '-' : String(value)
}

async function handleSubmit(): Promise<void> {
  if (!form.judgement) {
    toast.warning('진성/가성 여부를 선택해 주세요.')
    return
  }

  const notiNumber = props.order?.notiNumber
  if (!notiNumber) {
    toast.error('통지번호가 없어 판정을 저장할 수 없습니다.')
    return
  }

  const ok = await callApi(
    () =>
      judgeErpNotiVerdict(notiNumber, {
        verdictCode: form.judgement,
        verdictReason: optionalText(form.reason),
      }).then(() => true),
    {
      successToast: { text: '판정을 저장했습니다.' },
      errorToast: { text: '판정 저장에 실패했습니다.' },
    },
  )
  if (ok) {
    emit('submitted')
    emit('update:modelValue', false)
  }
}
</script>

<style scoped lang="scss">
.order-judgement-modal-dialog {
  border-radius: 8px;
}

.order-judgement-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;

  &__summary {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 16px;
    background-color: var(--color-secondary-navy-200);
    border-radius: 8px;
  }

  &__summary-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 16px;
  }

  &__summary-row:has(&__summary-item--full) {
    grid-template-columns: minmax(0, 1fr);
  }

  &__summary-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  &__summary-value {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  &__threshold-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px 0 10px;
  }

  &__reason {
    :deep(.el-textarea__inner) {
      height: 207px;
      min-height: 207px;
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 16px;
    width: 100%;
  }

  &__footer-right {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
}
</style>
