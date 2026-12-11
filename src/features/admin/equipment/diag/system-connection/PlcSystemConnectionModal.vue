<template>
  <!-- TODO: 미완 — DULM/ECM 진단타입 전용 PLC IP 입력 모달. 검증 규칙 미정. -->
  <AppModal
    :model-value="modelValue"
    title="시스템연결 설정"
    width="486px"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="handleConfirm"
    @closed="resetModal"
  >
    <div class="plc-system-connection-modal">
      <label class="plc-system-connection-modal__field">
        <span class="plc-system-connection-modal__label">PLC IP</span>
        <AppInput v-model="plcIp" size="sm" full-width placeholder="PLC IP 입력" />
      </label>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import { AppInput, AppModal } from '@/components/app'

const props = defineProps<{
  modelValue: boolean
  selectedReferenceId?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  select: [referenceId: string]
  closed: []
}>()

const plcIp = ref('')

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) return
    plcIp.value = props.selectedReferenceId ?? ''
  },
)

function handleConfirm(): void {
  emit('select', plcIp.value)
  emit('update:modelValue', false)
}

function resetModal(): void {
  plcIp.value = ''
  emit('closed')
}
</script>

<style scoped lang="scss">
.plc-system-connection-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 120px;

  &__field {
    display: flex;
    align-items: center;
    gap: 14px;
    width: 100%;
  }

  &__label {
    flex: none;
    min-width: 68px;
    color: var(--color-neutral-gray-700);
    @include typography('label-md-m');
  }
}
</style>
