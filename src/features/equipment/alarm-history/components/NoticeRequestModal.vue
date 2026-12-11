<template>
  <AppModal
    :class="[
      'notice-request-modal-dialog',
      { 'notice-request-modal-dialog--chatbot-open': aiChatbotModalOpen },
    ]"
    :model-value="modelValue"
    :title="title"
    width="640px"
    @update:model-value="handleModelValueUpdate"
  >
    <div class="notice-request-modal">
      <section class="notice-request-modal__summary" aria-label="알람 정보">
        <div
          v-for="row in summaryRows"
          :key="row[0].label"
          class="notice-request-modal__summary-row"
        >
          <div v-for="item in row" :key="item.label" class="notice-request-modal__summary-item">
            <Typography variant="body-xs-m" color="var(--color-neutral-gray-700)" line-height="1">
              {{ item.label }}
            </Typography>

            <div class="notice-request-modal__summary-value">
              <AppChip v-if="item.type === 'alarmLevel'" :variant="alarmLevelVariant">
                {{ item.value }}
              </AppChip>
              <template v-else-if="item.type === 'threshold'">
                <Typography variant="label-md-m" color="var(--color-neutral-gray-900)">
                  {{ item.value }}
                </Typography>
                <span
                  class="notice-request-modal__threshold-dot"
                  :style="{ backgroundColor: item.dot ? healthStatusColors[item.dot] : undefined }"
                  aria-hidden="true"
                />
              </template>
              <template v-else-if="item.type === 'latestData'">
                <Typography variant="label-md-m" color="var(--color-neutral-gray-900)">
                  {{ item.value }}
                </Typography>
                <Typography variant="label-md-m" color="var(--color-neutral-gray-500)">
                  {{ item.meta }}
                </Typography>
              </template>
              <template v-else-if="item.type === 'stats'">
                <span
                  v-for="stat in statsItems"
                  :key="stat.label"
                  class="notice-request-modal__stat"
                >
                  <Typography variant="label-md-m" color="var(--color-neutral-gray-800)">
                    {{ stat.label }}
                  </Typography>
                  <Typography variant="label-md-m" color="var(--color-neutral-gray-900)">
                    {{ stat.value }}
                  </Typography>
                </span>
              </template>
              <Typography
                v-else-if="item.type === 'link'"
                as="a"
                variant="label-md-m"
                color="var(--color-primary-500)"
                :href="item.value"
                target="_blank"
                rel="noreferrer"
              >
                {{ item.value }}
              </Typography>
              <Typography v-else variant="label-md-m" color="var(--color-neutral-gray-900)">
                {{ item.value }}
              </Typography>
            </div>
          </div>
        </div>
      </section>

      <div class="notice-request-modal__form">
        <FormField label="진단 키워드" align="center">
          <AppSelect
            v-model="form.keyword"
            placeholder="예시) 베어링고장, 진동 이상 등"
            full-width
            :options="keywordOptions"
            :disabled="readonly"
          />
        </FormField>

        <FormField label="진단상세내용" full>
          <AppTextarea
            v-model="form.diagnosisDetail"
            placeholder="입력"
            full-width
            :rows="6"
            :readonly="readonly"
          />
        </FormField>

        <FormField label="별도 코멘트" full>
          <AppTextarea
            v-model="form.comment"
            placeholder="입력"
            full-width
            :rows="6"
            :readonly="readonly"
          />
        </FormField>

        <FormField label="첨부파일" align="center">
          <div class="notice-request-modal__file">
            <AppInput v-model="form.fileName" placeholder="선택" readonly full-width />
            <AppButton
              v-if="!readonly"
              variant="line"
              size="sm"
              tone="primary"
              @click="openFilePicker"
            >
              가져오기
            </AppButton>
          </div>
        </FormField>
      </div>
    </div>

    <template #footer="{ close }">
      <div
        class="notice-request-modal__footer"
        :class="{ 'notice-request-modal__footer--end': readonly }"
      >
        <template v-if="readonly">
          <AppButton size="md" @click="close">닫기</AppButton>
        </template>
        <template v-else>
          <div class="notice-request-modal__footer-left">
            <AppButton
              class="notice-request-modal__chatbot-button"
              variant="line"
              size="md"
              tone="primary"
              @click="openAiChatbotModal"
            >
              <span class="notice-request-modal__chatbot-button-content">
                <Icon name="smart_toy" :size="20" color="var(--color-primary-500)" />
                <Typography as="span" variant="body-xs-m" color="var(--color-neutral-gray-700)">
                  AI Chatbot
                </Typography>
              </span>
            </AppButton>
            <AppButton variant="line" size="md" tone="primary">AI 자동진단</AppButton>
          </div>

          <div class="notice-request-modal__footer-right">
            <AppButton variant="line" size="md" @click="close">취소</AppButton>
            <AppButton size="md" @click="handleSubmit">{{ submitLabel }}</AppButton>
          </div>
        </template>
      </div>
    </template>
  </AppModal>

  <AiChatbotModal v-if="modelValue && aiChatbotModalOpen" :model-value="aiChatbotModalOpen" />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'

import { getNotiRequestInfo, type NotiRequestInfoResponse } from '@/apis/alarms/alarmsApi'
import {
  addErpNotiFiles,
  createErpNoti,
  type CreateErpNotiRequest,
  deleteErpNotiFiles,
  type ErpNotiResponse,
  getErpNoti,
  updateErpNoti,
  type UpdateErpNotiRequest,
} from '@/apis/erpNotis/erpNotiApi'
import { uploadFile } from '@/apis/files/fileApi'
import {
  AppButton,
  AppChip,
  AppInput,
  AppModal,
  AppSelect,
  AppTextarea,
  Icon,
} from '@/components/app'
import { FormField } from '@/components/common/form'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { useFileUploadPicker } from '@/composables/useFileUploadPicker'
import { useLocalizedName } from '@/composables/useLocalizedName'
import {
  type HealthStatus,
  healthStatusColors,
  normalizeHealthStatus,
} from '@/constants/healthStatus'
import { useAuthStore } from '@/stores/auth'
import { callApi } from '@/utils/api/callApi'
import { optionalText } from '@/utils/convert'
import { formatDateTime } from '@/utils/date'
import { toast } from '@/utils/toast'

import AiChatbotModal from './AiChatbotModal.vue'

// 알람 행 타입에 묶지 않고 필요한 식별자만 받아 alarm-history(생성)·order-history(읽기) 양쪽에서 재사용
const props = defineProps<{
  modelValue: boolean
  alarmId?: number
  notiNumber?: string
  equipmentNo?: string
  alarmLevel?: HealthStatus
  // PM 전송 상태(PM_SENT_TYPE). MODIFIED면 기존 통지 수정(PUT), 그 외엔 신규 생성(POST)
  sendStatus?: string
  // 읽기 전용: 폼 입력/생성 없이 기존 통지 내용을 보기만 한다
  readonly?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submitted: []
}>()

const authStore = useAuthStore()

type SummaryItemType = 'text' | 'alarmLevel' | 'threshold' | 'latestData' | 'stats' | 'link'
type ThresholdDot = 'warning' | 'alert'

interface SummaryItem {
  label: string
  value: string
  type: SummaryItemType
  meta?: string
  dot?: ThresholdDot
}

interface StatItem {
  label: string
  value: string
}

const { options: keywordOptions } = useCodeOptions('QM_DIAGTYPE')

const form = reactive({
  keyword: undefined as string | undefined,
  diagnosisDetail: '',
  comment: '',
  fileName: '',
})

// 첨부파일: 선택 시점엔 File만 보관하고, 실제 업로드는 전송(생성) 시점에 수행
const selectedFile = ref<File>()
const aiChatbotModalOpen = ref(false)
// 수정 시 기존 통지에 붙어있던 파일 ID들 (새 파일을 안 고르면 그대로 재전송)
const prefilledFileIds = ref<number[]>([])
// 수정 시 첨부파일 매핑 추가/삭제에 쓰는 노티 PK (getErpNoti 응답의 id)
const notiId = ref<number>()

const { openFilePicker } = useFileUploadPicker({
  upload: (file) => Promise.resolve(file),
  successMessage: false,
  onSuccess: (file) => {
    selectedFile.value = file
    form.fileName = file.name
  },
})

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown, true)
})

const { getLabel: getStatusLabel } = useCodeOptions('HEALTH_STATUS')
const { localizedName } = useLocalizedName()

// 수정 상태는 PM 전송 상태(MODIFIED) 기준. MODIFIED면 기존 통지 수정(PUT), 그 외엔 신규 생성(POST)
const isEdit = computed(() => props.sendStatus === 'MODIFIED')

// 요약 정보: 모달 열릴 때 alarmId로 GET /alarms/{alarmId}/noti-request-info 조회
const info = ref<NotiRequestInfoResponse>()

watch(
  () => [props.modelValue, props.alarmId] as const,
  async ([open, alarmId]) => {
    if (!open) {
      resetForm()
      aiChatbotModalOpen.value = false
      info.value = undefined
      return
    }
    if (alarmId == null) return
    info.value = await callApi(() => getNotiRequestInfo(alarmId), {
      errorToast: { text: '통지 요청 정보를 불러오지 못했습니다.' },
    })

    // 수정/읽기 모드이고 통지번호가 있으면 단건조회로 폼 prefill (신규 생성은 빈 폼 유지)
    const notiNumber = props.notiNumber
    if (notiNumber && (props.readonly || isEdit.value)) {
      const noti = await callApi(() => getErpNoti(notiNumber), {
        errorToast: { text: '기존 통지 내역을 불러오지 못했습니다.' },
      })
      if (noti) prefillForm(noti)
    }
  },
  { immediate: true },
)

const alarmLevelVariant = computed(() =>
  normalizeHealthStatus(info.value?.alarmLevel ?? props.alarmLevel),
)

// 읽기 전용이면 '통지 상세', 생성/수정이면 '통지 요청'
const title = computed(() => (props.readonly ? '통지 상세' : '통지 요청'))
const submitLabel = computed(() => (isEdit.value ? '수정' : '생성'))

const statsItems = computed<StatItem[]>(() => [
  { label: '평균값', value: numberText(info.value?.avgValue) },
  { label: '분산값', value: numberText(info.value?.varianceValue) },
])

const summaryRows = computed<SummaryItem[][]>(() => {
  const i = info.value
  return [
    [
      { label: '작성자', value: displayValue(authStore.user?.name), type: 'text' },
      {
        label: '설비',
        value: displayValue(
          localizedName({ nameKo: i?.equipmentNameKo, nameEn: i?.equipmentNameEn }),
        ),
        type: 'text',
      },
    ],
    [
      { label: '작성자ID', value: displayValue(authStore.user?.empNo), type: 'text' },
      { label: '설비번호', value: displayValue(i?.equipmentNo), type: 'text' },
    ],
    [
      {
        label: '알람발생항목',
        value: displayValue(localizedName({ nameKo: i?.targetName, nameEn: i?.targetNameEn })),
        type: 'text',
      },
      {
        label: '알람 상태',
        value: i?.alarmLevel ? getStatusLabel(normalizeHealthStatus(i.alarmLevel)) : '-',
        type: 'alarmLevel',
      },
    ],
    [
      { label: '알람발생값', value: displayValue(i?.targetValue), type: 'text' },
      {
        label: '경고 임계값',
        value: numberText(i?.thresholdAlertMin),
        type: 'threshold',
        dot: 'alert',
      },
    ],
    [
      {
        label: '최근데이터',
        value: displayValue(i?.latestDataValue),
        meta: formatDateTime(i?.latestDataCollectedAt),
        type: 'latestData',
      },
      {
        label: '주의 임계값',
        value: numberText(i?.thresholdWarningMin),
        type: 'threshold',
        dot: 'warning',
      },
    ],
    [
      { label: 'PMI 누적건수', value: numberText(i?.pmiCount), type: 'text' },
      { label: 'PMI 경과시간', value: minutesText(i?.pmiElapsedMinutes), type: 'text' },
    ],
    [
      { label: '통계항목', value: '', type: 'stats' },
      { label: '해당 설비페이지 URL', value: displayValue(i?.equipmentPageUrl), type: 'link' },
    ],
  ]
})

function displayValue(value: string | undefined): string {
  return value && value.length > 0 ? value : '-'
}

function numberText(value: number | undefined): string {
  return value == null ? '-' : String(value)
}

function minutesText(value: number | undefined): string {
  return value == null ? '-' : `${value}분`
}

function openAiChatbotModal(): void {
  aiChatbotModalOpen.value = true
}

function handleModelValueUpdate(value: boolean): void {
  if (!value) {
    aiChatbotModalOpen.value = false
  }
  emit('update:modelValue', value)
}

function handleDocumentPointerDown(event: PointerEvent): void {
  if (!props.modelValue || !aiChatbotModalOpen.value) return
  if (!(event.target instanceof Element)) return

  const isInsideNoticeModal = Boolean(event.target.closest('.notice-request-modal-dialog'))
  const isInsideChatbotPanel = Boolean(event.target.closest('.ai-chatbot-panel'))
  if (isInsideNoticeModal || isInsideChatbotPanel) return

  aiChatbotModalOpen.value = false
}

// 기존 통지(ErpNotiResponse) 값으로 폼 prefill (수정 케이스)
function prefillForm(noti: ErpNotiResponse): void {
  notiId.value = noti.id
  form.diagnosisDetail = noti.notiText ?? ''
  form.comment = noti.requestText ?? ''

  const files = noti.files ?? []
  prefilledFileIds.value = files.map((file) => file.fileId).filter((id): id is number => id != null)
  form.fileName = files
    .map((file) => file.fileName ?? '')
    .filter(Boolean)
    .join(', ')
}

function resetForm(): void {
  form.keyword = undefined
  form.diagnosisDetail = ''
  form.comment = ''
  form.fileName = ''
  selectedFile.value = undefined
  prefilledFileIds.value = []
  notiId.value = undefined
}

async function handleSubmit(): Promise<void> {
  const alarmId = props.alarmId
  if (alarmId == null) return

  // MODIFIED(수정 상태) + 통지번호 있으면 수정(PUT), 그 외엔 신규 생성(POST)
  const ok =
    isEdit.value && props.notiNumber
      ? await submitUpdate(props.notiNumber)
      : await submitCreate(alarmId)
  if (ok) {
    emit('submitted')
    emit('update:modelValue', false)
  }
}

// 신규 생성: 첨부파일 업로드 후 createErpNoti(POST)
async function submitCreate(alarmId: number): Promise<boolean> {
  let fileIds: number[] | undefined
  if (selectedFile.value) {
    const file = selectedFile.value
    const uploaded = await callApi(() => uploadFile(file), {
      errorToast: { text: '첨부파일 업로드에 실패했습니다.' },
    })
    if (!uploaded) return false
    fileIds = [uploaded.id]
  } else if (prefilledFileIds.value.length) {
    fileIds = prefilledFileIds.value
  }

  const payload: CreateErpNotiRequest = {
    alarmId,
    equipmentNo: props.equipmentNo ?? '',
    requesterEmpNo: authStore.user?.empNo,
    notiText: optionalText(form.diagnosisDetail),
    requestText: optionalText(form.comment),
    fileIds,
  }

  return (
    (await callApi(() => createErpNoti(payload).then(() => true), {
      successToast: { text: '통지를 생성했습니다.' },
      errorToast: { text: '통지 생성에 실패했습니다.' },
    })) ?? false
  )
}

// 수정: 텍스트는 updateErpNoti(PUT), 첨부파일은 별도 매핑 API로 교체
async function submitUpdate(notiNumber: string): Promise<boolean> {
  const currentNotiId = notiId.value

  // 새 첨부파일은 매핑 대상 노티 PK(notiId)가 있어야 붙일 수 있다. 없으면 업로드 전에 막아
  // 스토리지에 고아 파일이 생기는 것을 방지한다. (기존 통지 조회 실패 등으로 notiId 미확보 상황)
  if (selectedFile.value && currentNotiId == null) {
    toast.error('기존 통지 정보를 불러오지 못해 첨부파일을 변경할 수 없습니다.', { title: '오류' })
    return false
  }

  let newFileId: number | undefined
  if (selectedFile.value) {
    const file = selectedFile.value
    const uploaded = await callApi(() => uploadFile(file), {
      errorToast: { text: '첨부파일 업로드에 실패했습니다.' },
    })
    if (!uploaded) return false
    newFileId = uploaded.id
  }

  const payload: UpdateErpNotiRequest = {
    notiText: optionalText(form.diagnosisDetail),
    requestText: optionalText(form.comment),
  }

  const ok = await callApi(
    async () => {
      await updateErpNoti(notiNumber, payload)
      if (newFileId != null && currentNotiId != null) {
        await addErpNotiFiles(currentNotiId, [newFileId])
        if (prefilledFileIds.value.length) {
          await deleteErpNotiFiles(currentNotiId, prefilledFileIds.value)
        }
      }
      return true
    },
    {
      successToast: { text: '통지를 수정했습니다.' },
      errorToast: { text: '통지 수정에 실패했습니다.' },
    },
  )

  return ok ?? false
}
</script>

<style scoped lang="scss">
@media (min-width: 1122px) {
  :global(.notice-request-modal-dialog.app-modal.notice-request-modal-dialog--chatbot-open) {
    transform: translateX(-229px);
  }
}

.notice-request-modal {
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

  &__summary-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
  }

  &__summary-value {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 14px;
    min-width: 0;
  }

  &__threshold-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    // 색상은 healthStatusColors로 인라인 바인딩
  }

  &__stat {
    display: inline-flex;
    gap: 8px;
    align-items: center;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px 0 10px;
  }

  &__file {
    display: flex;
    flex: 1 1 auto;
    gap: 8px;
    min-width: 0;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;

    &--end {
      justify-content: flex-end;
    }
  }

  &__footer-left,
  &__footer-right {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__chatbot-button.app-button--md {
    height: 38px;
    padding: 3px 8px;
  }

  &__chatbot-button {
    color: var(--color-neutral-gray-700);
  }

  &__chatbot-button-content {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }
}
</style>
