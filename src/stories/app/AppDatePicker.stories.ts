import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppDatePicker, AppDateRangePicker } from '@/components/app'
import type { AppDateRangeValue } from '@/components/app/AppDateRangePicker.vue'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppDatePicker',
  component: AppDatePicker,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Element Plus DatePicker를 감싼 앱 표준 날짜 선택 컴포넌트.',
      },
    },
  },
  argTypes: {
    modelValue: { control: 'text', description: '현재 날짜 값' },
    label: { control: 'text', description: '상단 라벨 텍스트' },
    size: {
      control: 'inline-radio',
      options: ['md', 'sm'],
      description: '날짜 입력 높이 크기',
    },
    placeholder: { control: 'text', description: 'placeholder 텍스트' },
    disabled: { control: 'boolean', description: '비활성화 상태' },
    clearable: { control: 'boolean', description: '선택값 지우기 허용' },
    error: { control: 'boolean', description: '에러 상태' },
    fullWidth: { control: 'boolean', description: '부모 컨테이너 너비를 모두 사용' },
    width: { control: 'number', description: '고정 너비' },
    teleported: { control: 'boolean', description: 'date picker popup teleport 여부' },
  },
  args: {
    modelValue: '2026.01.23',
    label: '기간',
    size: 'md',
    placeholder: '날짜 선택',
    disabled: false,
    clearable: false,
    error: false,
    fullWidth: false,
    width: 180,
    teleported: true,
  },
} satisfies Meta<typeof AppDatePicker>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppDatePicker },
      setup() {
        const value = ref(args.modelValue)
        return { args, value }
      },
      template: `
        <div style="width: 240px; padding: 16px; background: #fff;">
          <AppDatePicker
            v-model="value"
            :label="args.label"
            :size="args.size"
            :placeholder="args.placeholder"
            :disabled="args.disabled"
            :clearable="args.clearable"
            :error="args.error"
            :full-width="args.fullWidth"
            :width="args.width"
            :teleported="args.teleported"
          />
        </div>
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppDatePicker } from '@/components/app'

const value = ref('2026.01.23')
</script>

<template>
  <AppDatePicker v-model="value" label="기간" :width="180" />
</template>`,
)

export const DateAndRange: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppDatePicker, AppDateRangePicker },
      setup() {
        const dateValue = ref('2026.01.23')
        const rangeValue = ref<AppDateRangeValue>(['2026.01.23', '2026.01.23'])
        return { dateValue, rangeValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:20px; width:420px; padding:16px; background:#fff;">
          <div style="display:flex; flex-direction:column; gap:12px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">DatePicker</span>
            <AppDatePicker v-model="dateValue" label="기간" :width="180" />
          </div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">DateRangePicker</span>
            <AppDateRangePicker v-model="rangeValue" />
          </div>
        </div>
      `,
    }),
  },
  `<!-- 단일 날짜 선택 -->
<AppDatePicker v-model="dateValue" label="기간" :width="180" />

<!-- 기간 선택 -->
<AppDateRangePicker v-model="rangeValue" />`,
)

export const Sizes: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppDatePicker, AppDateRangePicker },
      setup() {
        const mdValue = ref('2026.01.23')
        const smValue = ref('2026.01.23')
        const mdRangeValue = ref<AppDateRangeValue>(['2026.01.23', '2026.01.23'])
        const smRangeValue = ref<AppDateRangeValue>(['2026.01.23', '2026.01.23'])
        return { mdRangeValue, mdValue, smRangeValue, smValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:20px; padding:16px; background:#fff;">
          <AppDatePicker v-model="mdValue" label="기간" size="md" :width="180" />
          <AppDatePicker v-model="smValue" label="기간" size="sm" :width="160" />
          <AppDateRangePicker v-model="mdRangeValue" size="md" />
          <AppDateRangePicker v-model="smRangeValue" size="sm" :width="160" />
        </div>
      `,
    }),
  },
  `<AppDatePicker v-model="mdValue" label="기간" size="md" :width="180" />
<AppDatePicker v-model="smValue" label="기간" size="sm" :width="160" />
<AppDateRangePicker v-model="mdRangeValue" size="md" />
<AppDateRangePicker v-model="smRangeValue" size="sm" :width="160" />`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppDatePicker, AppDateRangePicker },
      setup() {
        const normalValue = ref('2026.01.23')
        const errorValue = ref('2026.01.23')
        const disabledValue = ref('2026.01.23')
        const rangeValue = ref<AppDateRangeValue>(['2026.01.23', '2026.01.23'])
        return { disabledValue, errorValue, normalValue, rangeValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:20px; width:420px; padding:16px; background:#fff;">
          <AppDatePicker v-model="normalValue" label="기간" :width="180" />
          <AppDatePicker v-model="errorValue" label="기간" error :width="180" />
          <AppDatePicker v-model="disabledValue" label="기간" disabled :width="180" />
          <AppDateRangePicker v-model="rangeValue" />
        </div>
      `,
    }),
  },
  `<AppDatePicker v-model="normalValue" label="기간" :width="180" />
<AppDatePicker v-model="errorValue" label="기간" error :width="180" />
<AppDatePicker v-model="disabledValue" label="기간" disabled :width="180" />
<AppDateRangePicker v-model="rangeValue" />`,
)
