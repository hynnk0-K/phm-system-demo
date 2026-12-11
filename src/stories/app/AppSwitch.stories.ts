import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref, watch } from 'vue'

import { AppSwitch } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppSwitch',
  component: AppSwitch,
  tags: ['autodocs'],
  parameters: {
    actions: { handles: ['change'] },
    docs: {
      description: {
        component: 'Figma 토글 스위치 기준으로 정리한 앱 표준 스위치',
      },
    },
  },
  argTypes: {
    modelValue: { control: 'boolean', description: '선택 여부' },
    disabled: { control: 'boolean' },
    ariaLabel: { control: 'text', description: '접근성 이름' },
    showLabels: { control: 'boolean', description: '사용/미사용 라벨 표시 여부' },
    inactiveLabel: { control: 'text', description: '비활성 상태 라벨' },
    activeLabel: { control: 'text', description: '활성 상태 라벨' },
  },
  args: {
    modelValue: false,
    disabled: false,
    ariaLabel: '토글',
    showLabels: false,
    inactiveLabel: '미사용',
    activeLabel: '사용',
  },
} satisfies Meta<typeof AppSwitch>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppSwitch },
      setup() {
        const checked = ref(args.modelValue)
        watch(
          () => args.modelValue,
          (value) => {
            checked.value = value
          },
        )
        return { args, checked }
      },
      template: `
        <AppSwitch
          v-model="checked"
          :disabled="args.disabled"
          :aria-label="args.ariaLabel"
          :show-labels="args.showLabels"
          :inactive-label="args.inactiveLabel"
          :active-label="args.activeLabel"
        />
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppSwitch } from '@/components/app'

const checked = ref(false)
</script>

<template>
  <AppSwitch v-model="checked" aria-label="토글" />
</template>`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppSwitch },
      setup() {
        const off = ref(false)
        const on = ref(true)
        const disabledOff = ref(false)
        const disabledOn = ref(true)
        return { off, on, disabledOff, disabledOn }
      },
      template: `
        <div style="display:grid; grid-template-columns:repeat(2, max-content); gap:16px 32px; align-items:center;">
          <AppSwitch v-model="off" aria-label="Off" />
          <AppSwitch v-model="on" aria-label="On" />
          <AppSwitch v-model="disabledOff" aria-label="Disabled off" disabled />
          <AppSwitch v-model="disabledOn" aria-label="Disabled on" disabled />
        </div>
      `,
    }),
  },
  `<AppSwitch v-model="off" aria-label="Off" />
<AppSwitch v-model="on" aria-label="On" />
<AppSwitch v-model="disabledOff" aria-label="Disabled off" disabled />
<AppSwitch v-model="disabledOn" aria-label="Disabled on" disabled />`,
)

export const WithLabels: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppSwitch },
      setup() {
        const isUse = ref(true)
        return { isUse }
      },
      template: `
        <AppSwitch v-model="isUse" aria-label="사용여부" show-labels />
      `,
    }),
  },
  `<AppSwitch v-model="isUse" aria-label="사용여부" show-labels />`,
)
