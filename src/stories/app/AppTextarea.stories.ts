import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppTextarea } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppTextarea',
  component: AppTextarea,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Element Plus Input textarea를 감싼 앱 표준 여러 줄 입력 컴포넌트.',
      },
    },
  },
  argTypes: {
    modelValue: { control: 'text', description: '현재 입력값' },
    placeholder: { control: 'text', description: 'placeholder 텍스트' },
    rows: { control: 'number', description: '기본 행 수' },
    resize: {
      control: 'inline-radio',
      options: ['none', 'both', 'horizontal', 'vertical'],
      description: '사용자 크기 조절 방향',
    },
    disabled: { control: 'boolean', description: '비활성화 상태' },
    readonly: { control: 'boolean', description: '읽기 전용 상태' },
    clearable: { control: 'boolean', description: '입력값 지우기 허용' },
    fullWidth: { control: 'boolean', description: '부모 컨테이너 너비를 모두 사용' },
    error: { control: 'boolean', description: '에러 상태' },
  },
  args: {
    modelValue: '',
    placeholder: '입력',
    rows: 3,
    resize: 'none',
    disabled: false,
    readonly: false,
    clearable: false,
    fullWidth: true,
    error: false,
  },
} satisfies Meta<typeof AppTextarea>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppTextarea },
      setup() {
        const value = ref(args.modelValue)
        return { args, value }
      },
      template: `
        <div style="width:412px; max-width:100%;">
          <AppTextarea
            v-model="value"
            :placeholder="args.placeholder"
            :rows="args.rows"
            :resize="args.resize"
            :disabled="args.disabled"
            :readonly="args.readonly"
            :clearable="args.clearable"
            :full-width="args.fullWidth"
            :error="args.error"
          />
        </div>
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppTextarea } from '@/components/app'

const value = ref('')
</script>

<template>
  <AppTextarea v-model="value" placeholder="입력" full-width />
</template>`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppTextarea },
      setup() {
        const normalValue = ref('')
        const typedValue = ref('통지 내역 예시입니다.')
        const errorValue = ref('')
        const disabledValue = ref('')
        return { disabledValue, errorValue, normalValue, typedValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:412px; max-width:100%;">
          <AppTextarea v-model="normalValue" full-width placeholder="입력" />
          <AppTextarea v-model="typedValue" full-width placeholder="입력" />
          <AppTextarea v-model="errorValue" full-width error placeholder="입력" />
          <AppTextarea v-model="disabledValue" full-width disabled placeholder="입력" />
        </div>
      `,
    }),
  },
  `<AppTextarea v-model="normalValue" full-width placeholder="입력" />
<AppTextarea v-model="typedValue" full-width placeholder="입력" />
<AppTextarea v-model="errorValue" full-width error placeholder="입력" />
<AppTextarea v-model="disabledValue" full-width disabled placeholder="입력" />`,
)

export const WidthAndRows: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppTextarea },
      setup() {
        const shortValue = ref('')
        const longValue = ref('')
        return { longValue, shortValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:520px; max-width:100%;">
          <AppTextarea v-model="shortValue" placeholder="3 rows / fixed width" :rows="3" />
          <AppTextarea v-model="longValue" placeholder="5 rows / full width" :rows="5" full-width />
        </div>
      `,
    }),
  },
  `<AppTextarea v-model="shortValue" placeholder="3 rows / fixed width" :rows="3" />
<AppTextarea v-model="longValue" placeholder="5 rows / full width" :rows="5" full-width />`,
)
