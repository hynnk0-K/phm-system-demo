<template>
  <AppModal
    :model-value="modelValue"
    title="시스템연결 설정"
    width="500px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
    @closed="resetForm"
  >
    <div class="system-connection-settings-modal">
      <section class="system-connection-settings-modal__section">
        <Typography variant="body-md-b" color="var(--color-neutral-black)">
          시스템 정보
        </Typography>

        <FormField label="시스템 명" :label-width="70">
          <AppInput v-model="form.systemName" full-width placeholder="입력" />
        </FormField>

        <FormField label="시스템 ID" :label-width="70">
          <AppInput v-model="form.systemId" full-width placeholder="입력" />
        </FormField>

        <FormField label="시스템분류" :label-width="70">
          <AppSelect
            v-model="form.category"
            :options="props.categoryOptions"
            full-width
            placeholder="입력 및 선택"
          />
        </FormField>

        <FormField label="DB 명" :label-width="70">
          <AppInput v-model="form.databaseName" full-width placeholder="입력" />
        </FormField>
      </section>

      <section class="system-connection-settings-modal__section">
        <Typography variant="body-md-b" color="var(--color-neutral-black)">연결</Typography>

        <FormField label="DB Type" :label-width="70">
          <AppSelect
            v-model="form.databaseType"
            :options="databaseTypeOptions"
            full-width
            placeholder="입력 및 선택"
          />
        </FormField>

        <FormField label="DB Protocol" :label-width="70">
          <AppSelect
            v-model="form.databaseProtocol"
            :options="databaseProtocolOptions"
            full-width
            placeholder="입력 및 선택"
          />
        </FormField>

        <FormField label="DB IP/Port" :label-width="70">
          <div class="system-connection-settings-modal__inline-fields">
            <AppInput v-model="form.ip" full-width placeholder="IP 입력" />
            <AppInput v-model="form.port" full-width placeholder="Port 입력" />
          </div>
        </FormField>

        <FormField label="DB ID/PW" :label-width="70">
          <div class="system-connection-settings-modal__inline-fields">
            <AppInput v-model="form.databaseUserId" full-width placeholder="ID 입력" />
            <AppInput
              v-model="form.databasePassword"
              type="password"
              full-width
              placeholder="PW 입력"
            />
          </div>
        </FormField>

        <FormField label="Query" :label-width="70">
          <AppTextarea v-model="form.query" full-width placeholder="입력" />
        </FormField>

        <FormField label="수집주기" :label-width="70">
          <div class="system-connection-settings-modal__cycle-field">
            <AppInput v-model="form.collectionCycle" :width="80" placeholder="입력" />
            <Typography
              class="system-connection-settings-modal__cycle-unit"
              variant="body-md-m"
              color="var(--color-neutral-gray-700)"
              line-height="16px"
            >
              ms
            </Typography>
          </div>
        </FormField>
      </section>
    </div>

    <template #footer="{ close }">
      <div class="system-connection-settings-modal__footer">
        <AppButton variant="line" @click="close">취소</AppButton>
        <AppButton variant="line" tone="primary" @click="checkConnection">연결체크</AppButton>
        <AppButton @click="save">저장</AppButton>
      </div>
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue'

import {
  checkInfoInterfaceConnection,
  type ConnectionTestRequest,
  type InfoInterfaceResponse,
} from '@/apis/interfaces/interfaceApi'
import { AppButton, AppInput, AppModal, AppSelect, AppTextarea, Typography } from '@/components/app'
import { FormField } from '@/components/common/form'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { callApi } from '@/utils/api/callApi'
import { toInputText } from '@/utils/convert'
import { toast } from '@/utils/toast'

import type { SystemConnectionSettingsForm } from '../types'

const emptyForm: SystemConnectionSettingsForm = {
  category: '',
  systemName: '',
  systemId: '',
  databaseName: '',
  databaseType: '',
  databaseProtocol: '',
  ip: '',
  port: '',
  databaseUserId: '',
  databasePassword: '',
  query: '',
  collectionCycle: '',
}

interface CategoryOption {
  label: string
  value: string
}

const { options: databaseTypeOptions } = useCodeOptions('INTERFACE_TYPE')
const { options: databaseProtocolOptions } = useCodeOptions('PROTOCOL_TYPE')

const props = defineProps<{
  modelValue: boolean
  connection?: InfoInterfaceResponse
  defaultCategory?: string
  categoryOptions: CategoryOption[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  save: [value: SystemConnectionSettingsForm]
}>()

const form = reactive<SystemConnectionSettingsForm>({ ...emptyForm })

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) return
    Object.assign(
      form,
      props.connection
        ? createFormFromConnection(props.connection)
        : { ...emptyForm, category: props.defaultCategory ?? '' },
    )
  },
)

function createFormFromConnection(row: InfoInterfaceResponse): SystemConnectionSettingsForm {
  return {
    category: row.category ?? '',
    systemName: row.name,
    systemId: row.code ?? '',
    databaseName: row.accessPoint ?? '',
    databaseType: row.typeCode ?? '',
    databaseProtocol: row.protocol,
    ip: row.address,
    port: row.portNumber,
    databaseUserId: row.userId ?? '',
    databasePassword: row.userPassword ?? '',
    query: row.searchSql ?? '',
    collectionCycle: toInputText(row.collectionInterval),
  }
}

async function checkConnection(): Promise<void> {
  // BE 배포 후 생성 타입에 id가 포함되면 임시 확장을 제거한다.
  const payload: ConnectionTestRequest & { id?: number } = {
    id: props.connection?.id,
    typeCode: form.databaseType,
    address: form.ip,
    portNumber: form.port,
    accessPoint: form.databaseName,
    userId: form.databaseUserId,
    userPassword: form.databasePassword,
  }
  const isConnected = await callApi(() => checkInfoInterfaceConnection(payload), {
    errorToast: { text: '연결 상태를 확인하지 못했습니다.' },
  })
  if (isConnected == null) return

  if (isConnected) {
    toast.success('연결에 성공했습니다.', { title: '연결체크' })
  } else {
    toast.warning('연결에 실패했습니다.', { title: '연결체크' })
  }
}

function save(): void {
  emit('save', { ...form })
  emit('update:modelValue', false)
}

function resetForm(): void {
  Object.assign(form, emptyForm)
}
</script>

<style scoped lang="scss">
.system-connection-settings-modal {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__section {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-bottom: 16px;

    &:not(:last-child) {
      border-bottom: 1px solid var(--color-neutral-gray-300);
    }
  }

  &__inline-fields {
    display: flex;
    flex: 1 1 auto;
    gap: 8px;
    min-width: 0;
  }

  &__cycle-field {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  &__cycle-unit {
    display: inline-flex;
    flex: 0 0 12px;
    justify-content: center;
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    width: 100%;
  }
}
</style>
