import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref, watch } from 'vue'

import { AppRadioGroup } from '@/components/app'
import type { AppRadioOption } from '@/components/app/AppRadioGroup.vue'

import { withSource } from '../_utils'

const judgementOptions: AppRadioOption[] = [
  { label: '진성', value: 'T' },
  { label: '가성', value: 'F' },
  { label: '판단보류/추가정보', value: 'hold' },
]

const statusOptions: AppRadioOption[] = [
  { label: 'Normal', value: 'normal' },
  { label: 'Warning', value: 'warning' },
  { label: 'Alert', value: 'alert' },
]

const meta = {
  title: 'App/AppRadioGroup',
  component: AppRadioGroup,
  tags: ['autodocs'],
  parameters: {
    actions: { handles: ['change'] },
    docs: {
      description: {
        component: 'Element Plus Radio를 앱 표준 크기와 간격으로 감싼 라디오 그룹',
      },
    },
  },
  argTypes: {
    modelValue: { control: 'text', description: '선택된 option value' },
    options: { control: 'object', description: '라디오 옵션 목록' },
    size: {
      control: 'inline-radio',
      options: ['sm'],
      table: {
        type: { summary: "'sm'" },
        defaultValue: { summary: 'sm' },
      },
    },
    disabled: { control: 'boolean' },
  },
  args: {
    modelValue: 'T',
    options: judgementOptions,
    size: 'sm',
    disabled: false,
  },
} satisfies Meta<typeof AppRadioGroup>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppRadioGroup },
      setup() {
        const value = ref(args.modelValue)
        watch(
          () => args.modelValue,
          (nextValue) => {
            value.value = nextValue
          },
        )
        return { args, value }
      },
      template: `
        <AppRadioGroup
          v-model="value"
          :options="args.options"
          :size="args.size"
          :disabled="args.disabled"
        />
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppRadioGroup } from '@/components/app'

const value = ref('T')
const options = [
  { label: '진성', value: 'T' },
  { label: '가성', value: 'F' },
  { label: '판단보류/추가정보', value: 'hold' },
]
</script>

<template>
  <AppRadioGroup v-model="value" :options="options" />
</template>`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppRadioGroup },
      setup() {
        const defaultValue = ref('normal')
        const selectedValue = ref('warning')
        const disabledValue = ref('alert')
        const partialDisabledValue = ref('normal')
        const partialDisabledOptions: AppRadioOption[] = [
          { label: 'Normal', value: 'normal' },
          { label: 'Warning', value: 'warning', disabled: true },
          { label: 'Alert', value: 'alert' },
        ]
        return {
          defaultValue,
          selectedValue,
          disabledValue,
          partialDisabledValue,
          partialDisabledOptions,
          statusOptions,
        }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; align-items:flex-start;">
          <AppRadioGroup v-model="defaultValue" :options="statusOptions" />
          <AppRadioGroup v-model="selectedValue" :options="statusOptions" />
          <AppRadioGroup v-model="disabledValue" :options="statusOptions" disabled />
          <AppRadioGroup v-model="partialDisabledValue" :options="partialDisabledOptions" />
        </div>
      `,
    }),
  },
  `<AppRadioGroup v-model="defaultValue" :options="statusOptions" />
<AppRadioGroup v-model="selectedValue" :options="statusOptions" />
<AppRadioGroup v-model="disabledValue" :options="statusOptions" disabled />
<AppRadioGroup v-model="partialDisabledValue" :options="partialDisabledOptions" />`,
)

export const Judgement: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppRadioGroup },
      setup() {
        const value = ref('T')
        return { value, judgementOptions }
      },
      template: `
        <div style="display:flex; align-items:center; gap:16px;">
          <span style="min-width:72px; color:var(--color-neutral-gray-700); font-size:13px; font-weight:500; line-height:16px;">
            진성/가성여부
          </span>
          <AppRadioGroup v-model="value" :options="judgementOptions" />
        </div>
      `,
    }),
  },
  `<div class="judgement-field">
  <span class="judgement-field__label">진성/가성여부</span>
  <AppRadioGroup v-model="value" :options="judgementOptions" />
</div>`,
)
