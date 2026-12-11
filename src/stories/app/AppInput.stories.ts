import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppInput, Icon } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppInput',
  component: AppInput,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Figma 입력 필드 기준으로 정리한 앱 표준 입력 컴포넌트',
      },
    },
  },
  argTypes: {
    modelValue: { control: 'text' },
    label: { control: 'text' },
    type: {
      control: 'inline-radio',
      options: ['text', 'password', 'email', 'number', 'tel', 'url'],
    },
    size: { control: 'inline-radio', options: ['lg', 'md', 'sm'] },
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    clearable: { control: 'boolean' },
    showPassword: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    error: { control: 'boolean' },
    errorMessage: { control: 'text' },
  },
  args: {
    modelValue: '',
    label: undefined,
    type: 'text',
    size: 'md',
    placeholder: 'Label',
    disabled: false,
    readonly: false,
    clearable: false,
    showPassword: false,
    fullWidth: true,
    error: false,
    errorMessage: '입력 불가 텍스트가 있습니다',
  },
} satisfies Meta<typeof AppInput>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppInput },
      setup() {
        const value = ref(args.modelValue)
        return { args, value }
      },
      template: `
        <div style="width:412px; max-width:100%;">
          <AppInput
            v-model="value"
            :type="args.type"
            :size="args.size"
            :placeholder="args.placeholder"
            :disabled="args.disabled"
            :readonly="args.readonly"
            :clearable="args.clearable"
            :show-password="args.showPassword"
            :full-width="args.fullWidth"
            :error="args.error"
            :error-message="args.errorMessage"
          />
        </div>
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppInput } from '@/components/app'

const value = ref('')
</script>

<template>
  <AppInput v-model="value" size="md" placeholder="Label" full-width />
</template>`,
)

export const Sizes: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppInput },
      setup() {
        const lgValue = ref('')
        const mdValue = ref('')
        const smValue = ref('')
        return { lgValue, mdValue, smValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:412px; max-width:100%;">
          <AppInput v-model="lgValue" size="lg" full-width placeholder="Label" />
          <AppInput v-model="mdValue" size="md" full-width placeholder="Label" />
          <AppInput v-model="smValue" size="sm" full-width placeholder="Label" />
        </div>
      `,
    }),
  },
  `<AppInput v-model="lgValue" size="lg" full-width placeholder="Label" />
<AppInput v-model="mdValue" size="md" full-width placeholder="Label" />
<AppInput v-model="smValue" size="sm" full-width placeholder="Label" />`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppInput },
      setup() {
        const normalValue = ref('')
        const typedValue = ref('Label')
        const errorValue = ref('')
        const disabledValue = ref('')
        return { normalValue, typedValue, errorValue, disabledValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:412px; max-width:100%;">
          <AppInput v-model="normalValue" size="lg" full-width placeholder="Label" />
          <AppInput v-model="typedValue" size="lg" full-width placeholder="Label" />
          <AppInput
            v-model="errorValue"
            size="lg"
            full-width
            error
            label="Label"
            placeholder="Textfield"
            error-message="입력 불가 텍스트가 있습니다"
          />
          <AppInput v-model="disabledValue" size="lg" full-width disabled placeholder="Label" />
        </div>
      `,
    }),
  },
  `<AppInput v-model="normalValue" full-width placeholder="Label" />
<AppInput v-model="typedValue" full-width placeholder="Label" />
<AppInput
  v-model="errorValue"
  full-width
  error
  label="Label"
  placeholder="Textfield"
  error-message="입력 불가 텍스트가 있습니다"
/>
<AppInput v-model="disabledValue" full-width disabled placeholder="Label" />`,
)

export const WithLabel: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppInput },
      setup() {
        const value1 = ref('')
        const value2 = ref('')
        const value3 = ref('입력된 값')
        const value4 = ref('')
        return { value1, value2, value3, value4 }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:20px; width:320px; padding:16px; background:#fff;">
          <AppInput v-model="value1" size="md" full-width label="검색어" placeholder="검색" />
          <AppInput v-model="value2" size="sm" full-width label="기간" placeholder="날짜 선택" />
          <AppInput v-model="value3" size="md" full-width label="담당자" placeholder="이름 입력" />
          <AppInput v-model="value4" size="md" full-width label="상태" placeholder="선택" disabled />
        </div>
      `,
    }),
  },
  `<AppInput v-model="value" label="검색어" placeholder="검색" full-width />
<AppInput v-model="value" size="sm" label="기간" placeholder="날짜 선택" full-width />
<AppInput v-model="value" label="담당자" placeholder="이름 입력" full-width />
<AppInput v-model="value" label="상태" placeholder="선택" disabled full-width />`,
)

export const WithAffixes: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppInput, Icon },
      setup() {
        const value = ref('')
        const passwordValue = ref('')
        return { value, passwordValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:320px;">
          <AppInput v-model="value" size="md" full-width placeholder="검색">
            <template #suffix>
              <Icon name="search" :size="16" color="var(--color-neutral-gray-700)" />
            </template>
          </AppInput>
          <AppInput
            v-model="passwordValue"
            type="password"
            size="md"
            full-width
            show-password
            placeholder="비밀번호"
          />
        </div>
      `,
    }),
  },
  `<!-- suffix 슬롯으로 아이콘 부착 -->
<AppInput v-model="value" placeholder="검색" full-width>
  <template #suffix>
    <Icon name="search" :size="16" color="var(--color-neutral-gray-700)" />
  </template>
</AppInput>

<!-- password 타입 + show-password로 토글 -->
<AppInput v-model="passwordValue" type="password" show-password placeholder="비밀번호" full-width />`,
)
