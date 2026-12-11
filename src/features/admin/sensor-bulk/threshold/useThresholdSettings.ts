import { ref } from 'vue'

import type { AppTableEditableRow } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'
import { toast } from '@/utils/toast'

import { isRangeJudgeType } from './sensorJudgeType'
import type { ThresholdSettingsValue } from './ThresholdSettingsModal.vue'

// 모달이 필요로 하는 row의 최소 필드 집합
export interface ThresholdSettingsRowFields {
  nameKo: string
  nameEn: string
  judgeType: string
  thresholdAlertMin: string
  thresholdAlertMax: string
  thresholdWarningMin: string
  thresholdWarningMax: string
  thresholdNormalMin: string
  thresholdNormalMax: string
}

type ThresholdRow = ThresholdSettingsRowFields & AppTableEditableRow
type ThresholdField = keyof ThresholdSettingsRowFields

interface UseThresholdSettingsOptions<T extends ThresholdRow, P> {
  setField: (row: T, field: ThresholdField, value: string | number | null | undefined) => void
  refresh: () => Promise<void>
  toPayload: (row: T) => P
  create: (payload: P) => Promise<void>
  update: (id: number, payload: P) => Promise<void>
  // 추가/수정 대기 중인 행인지 여부 > true면 즉시 저장하지 않고 값만 행에 반영하여 행 저장 시 함께 저장
  isRowPending?: (row: T) => boolean
}

export function useThresholdSettings<T extends ThresholdRow, P>(
  options: UseThresholdSettingsOptions<T, P>,
) {
  const { setField, refresh, toPayload, create, update, isRowPending } = options

  const isThresholdModalOpen = ref(false)
  const thresholdSaving = ref(false)
  const selectedRow = ref<T | null>(null)

  // 판정타입이 바뀌면 직전 임계치는 의미가 안 맞으므로 6개 필드를 비운다.
  function updateJudgeType(row: T, value: string | number | null | undefined): void {
    if (row.judgeType === value) return
    setField(row, 'judgeType', value)
    if (row.thresholdAlertMin) setField(row, 'thresholdAlertMin', '')
    if (row.thresholdAlertMax) setField(row, 'thresholdAlertMax', '')
    if (row.thresholdWarningMin) setField(row, 'thresholdWarningMin', '')
    if (row.thresholdWarningMax) setField(row, 'thresholdWarningMax', '')
    if (row.thresholdNormalMin) setField(row, 'thresholdNormalMin', '')
    if (row.thresholdNormalMax) setField(row, 'thresholdNormalMax', '')
  }

  function openThresholdSettings(row: T): void {
    selectedRow.value = row
    isThresholdModalOpen.value = true
  }

  function handleThresholdModalVisibility(value: boolean): void {
    if (!value && thresholdSaving.value) return
    isThresholdModalOpen.value = value
    if (!value) selectedRow.value = null
  }

  function applyThresholdToRow(row: T, value: ThresholdSettingsValue): void {
    setField(row, 'thresholdNormalMin', value.thresholdNormalMin)
    setField(row, 'thresholdNormalMax', value.thresholdNormalMax)
    setField(row, 'thresholdWarningMin', value.thresholdWarningMin)
    setField(row, 'thresholdWarningMax', value.thresholdWarningMax)
    setField(row, 'thresholdAlertMin', value.thresholdAlertMin)
    setField(row, 'thresholdAlertMax', value.thresholdAlertMax)
  }

  async function applyThresholdSettings(value: ThresholdSettingsValue): Promise<void> {
    const row = selectedRow.value
    if (!row) return

    // 추가/수정 대기 중인 행이면 즉시 저장하지 않고 값만 행에 반영하여 행 저장 시 함께 저장
    if (isRowPending?.(row)) {
      applyThresholdToRow(row, value)
      isThresholdModalOpen.value = false
      selectedRow.value = null
      return
    }

    if (!row.nameKo.trim()) {
      toast.error('필수 항목을 입력해 주세요.')
      return
    }

    // 영속(비편집) 행은 임계치만 즉시 저장
    const payload = toPayload({ ...row, ...value })
    thresholdSaving.value = true

    const saved = await callApi(
      async () => {
        if (row.id > 0) {
          await update(row.id, payload)
        } else {
          await create(payload)
        }
        return true
      },
      {
        successToast: { text: '저장되었습니다.' },
        errorToast: { text: '임계치 설정을 저장하지 못했습니다.' },
      },
    )

    thresholdSaving.value = false
    if (!saved) return

    isThresholdModalOpen.value = false
    selectedRow.value = null
    await refresh()
  }

  return {
    isThresholdModalOpen,
    thresholdSaving,
    selectedRow,
    isRangeJudgeType,
    updateJudgeType,
    openThresholdSettings,
    handleThresholdModalVisibility,
    applyThresholdSettings,
  }
}
