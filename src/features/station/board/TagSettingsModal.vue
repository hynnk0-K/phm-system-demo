<template>
  <AppModal
    class="tag-settings-modal-dialog"
    :model-value="modelValue"
    title="태그 설정"
    width="532px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="tag-settings-modal">
      <div class="tag-settings-modal__content">
        <section
          v-for="section in tagSections"
          :key="section.title"
          class="tag-settings-modal__section"
        >
          <div class="tag-settings-modal__section-header">
            <Typography variant="body-md-b" color="var(--color-neutral-black)" line-height="18px">
              {{ section.title }}
            </Typography>
          </div>

          <div class="tag-settings-modal__rows">
            <template v-for="item in section.items" :key="item.id">
              <div class="tag-settings-modal__row">
                <div class="tag-settings-modal__label">
                  <span class="tag-settings-modal__bullet" aria-hidden="true" />
                  <Typography
                    variant="label-lg-m"
                    color="var(--color-neutral-black)"
                    line-height="20px"
                    nowrap
                  >
                    {{ item.label }}
                  </Typography>
                </div>
                <div v-if="item.toggle" class="tag-settings-modal__toggle">
                  <Typography
                    variant="body-lg-m"
                    color="var(--color-neutral-gray-700)"
                    line-height="1"
                  >
                    표출
                  </Typography>
                  <AppSwitch
                    :model-value="tagVisibility[item.id]"
                    :aria-label="`${item.label} 표출 여부`"
                    @update:model-value="(checked) => setTagVisibility(item.id, checked)"
                  />
                </div>
              </div>

              <div
                v-for="child in item.children"
                :key="child.id"
                class="tag-settings-modal__row tag-settings-modal__row--child"
              >
                <div class="tag-settings-modal__label">
                  <Icon
                    name="subdirectory_arrow_right"
                    :size="16"
                    color="var(--color-neutral-gray-400)"
                  />
                  <Typography
                    variant="label-lg-m"
                    color="var(--color-neutral-black)"
                    line-height="20px"
                    nowrap
                  >
                    {{ child.label }}
                  </Typography>
                </div>
                <div class="tag-settings-modal__toggle">
                  <Typography
                    variant="body-lg-m"
                    color="var(--color-neutral-gray-700)"
                    line-height="1"
                  >
                    표출
                  </Typography>
                  <AppSwitch
                    :model-value="tagVisibility[child.id]"
                    :aria-label="`${child.label} 표출 여부`"
                    @update:model-value="(checked) => setTagVisibility(child.id, checked)"
                  />
                </div>
              </div>
            </template>
          </div>
        </section>
      </div>

      <div class="tag-settings-modal__footer">
        <AppButton variant="line" size="md" :width="60" @click="close">취소</AppButton>
        <AppButton size="md" :width="60" @click="save">저장</AppButton>
      </div>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { AppButton, AppModal, AppSwitch, Icon, Typography } from '@/components/app'

type TagItem = {
  id: string
  label: string
  toggle?: boolean
  children?: TagItem[]
}

type TagSection = {
  title: string
  items: TagItem[]
}

defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const tagSections: TagSection[] = [
  {
    title: 'EV',
    items: [
      {
        id: 'measure-unit',
        label: '측정단위',
        children: [
          { id: 'equipment-1-sensor-1', label: '[설비명1] Sensor1' },
          { id: 'equipment-2-sensor-2', label: '[설비명2] Sensor2' },
        ],
      },
      { id: 'velocity', label: 'Velocity', toggle: true },
      { id: 'accel', label: 'Accel', toggle: true },
      { id: 'envelope', label: 'Envelope', toggle: true },
    ],
  },
  {
    title: 'M',
    items: [
      { id: 'inverter', label: 'Inverter', toggle: true },
      { id: 'current', label: 'Current', toggle: true },
    ],
  },
  {
    title: '유형3',
    items: [
      {
        id: 'spot-acoustic',
        label: 'Spot-Acoustic',
        toggle: true,
        children: [
          { id: 'rgb-image', label: 'RGB Image' },
          { id: 'fft-data', label: 'FFT Data' },
          { id: 'min-temp', label: 'Min Temp' },
        ],
      },
    ],
  },
  {
    title: '유형4',
    items: [{ id: 'spot-terminal', label: 'Spot-Terminal', toggle: true }],
  },
]

const tagVisibility = ref<Record<string, boolean>>(
  Object.fromEntries(
    tagSections.flatMap((section) =>
      section.items.flatMap((item) => [
        [item.id, false],
        ...(item.children ?? []).map((child) => [child.id, false]),
      ]),
    ),
  ),
)

function setTagVisibility(id: string, checked: boolean): void {
  tagVisibility.value[id] = checked
}

function close(): void {
  emit('update:modelValue', false)
}

function save(): void {
  close()
}
</script>

<style scoped lang="scss">
.tag-settings-modal {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  height: 869px;

  &__content {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 16px;
    min-height: 0;
    padding: 16px;
    overflow: auto;
    background-color: var(--color-secondary-navy-200);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__section {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--color-neutral-gray-300);
  }

  &__section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 24px;
    padding-bottom: 6px;
  }

  &__rows {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-width: 280px;
    min-height: 32px;

    &--child {
      padding-left: 16px;
    }
  }

  &__label {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__bullet {
    flex: 0 0 auto;
    width: 6px;
    height: 6px;
    background-color: var(--color-primary-500);
    border-radius: 50%;
  }

  &__toggle {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 8px;
    padding-right: 8px;
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
}
</style>
