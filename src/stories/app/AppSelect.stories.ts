import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppSelect } from '@/components/app'

import { withSource } from '../_utils'

const options = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 },
  { label: '100', value: 100 },
]

const meta = {
  title: 'App/AppSelect',
  component: AppSelect,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Element Plus Select를 감싼 앱 표준 선택 컴포넌트.',
      },
    },
  },
  argTypes: {
    modelValue: { control: 'number', description: '현재 선택값' },
    options: { control: 'object', description: '선택 가능한 옵션 목록' },
    label: { control: 'text', description: '상단 라벨 텍스트' },
    size: {
      control: 'inline-radio',
      options: ['lg', 'md', 'sm'],
      description: '선택 입력 높이 크기',
    },
    placeholder: { control: 'text', description: 'placeholder 텍스트' },
    disabled: { control: 'boolean', description: '비활성화 상태' },
    clearable: { control: 'boolean', description: '선택값 지우기 허용' },
    error: { control: 'boolean', description: '에러 상태' },
    fullWidth: { control: 'boolean', description: '부모 컨테이너 너비를 모두 사용' },
    width: { control: 'number', description: '고정 너비' },
    teleported: { control: 'boolean', description: 'dropdown teleport 여부' },
  },
} satisfies Meta<typeof AppSelect>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    args: {
      modelValue: 20,
      options,
      label: '상태',
      size: 'md',
      placeholder: '선택',
      disabled: false,
      clearable: true,
      error: false,
      fullWidth: false,
      width: 200,
      teleported: false,
    },
    render: (args) => ({
      components: { AppSelect },
      setup() {
        const value = ref(args.modelValue)
        return { args, value }
      },
      template: `
        <div style="width:320px;">
          <AppSelect v-bind="args" v-model="value" />
        </div>
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppSelect } from '@/components/app'

const value = ref(20)
const options = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 },
  { label: '100', value: 100 },
]
</script>

<template>
  <AppSelect v-model="value" :options="options" label="상태" placeholder="선택" :width="200" />
</template>`,
)

export const Sizes: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppSelect },
      setup() {
        const lgValue = ref(20)
        const mdValue = ref(20)
        const smValue = ref(20)
        return { lgValue, mdValue, options, smValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:320px;">
          <AppSelect v-model="lgValue" :options="options" size="lg" full-width placeholder="선택" />
          <AppSelect v-model="mdValue" :options="options" size="md" full-width placeholder="선택" />
          <AppSelect v-model="smValue" :options="options" size="sm" full-width placeholder="선택" />
        </div>
      `,
    }),
  },
  `<AppSelect v-model="value" :options="options" size="lg" full-width placeholder="선택" />
<AppSelect v-model="value" :options="options" size="md" full-width placeholder="선택" />
<AppSelect v-model="value" :options="options" size="sm" full-width placeholder="선택" />`,
)

export const WidthLabel: Story = withSource<Story>(
  {
    name: 'Width Label',
    render: () => ({
      components: { AppSelect },
      setup() {
        const widthValue = ref(20)
        const fullWidthValue = ref(20)
        const disabledValue = ref(20)
        return { disabledValue, fullWidthValue, options, widthValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:320px;">
          <AppSelect
            v-model="widthValue"
            :options="options"
            label="상태"
            placeholder="선택"
            :width="200"
            :teleported="false"
          />
          <AppSelect
            v-model="fullWidthValue"
            :options="options"
            label="상태"
            placeholder="선택"
            full-width
            :width="undefined"
            :teleported="false"
          />
          <AppSelect
            v-model="disabledValue"
            :options="options"
            label="상태"
            placeholder="선택"
            :width="200"
            :disabled="true"
            :teleported="false"
          />
        </div>
      `,
    }),
  },
  `<!-- 고정 너비 -->
<AppSelect v-model="value" :options="options" label="상태" placeholder="선택" :width="200" />

<!-- 부모 너비 사용 -->
<AppSelect v-model="value" :options="options" label="상태" placeholder="선택" full-width />

<!-- 비활성화 -->
<AppSelect v-model="value" :options="options" label="상태" placeholder="선택" :width="200" disabled />`,
)

const equipmentOptions = [
  { label: '음극 코터', value: 'coater' },
  { label: '음극재 믹서 #1', value: 'mixer' },
  { label: '음극 롤프레스', value: 'press' },
  { label: '음극 슬러리 탱크 #1', value: 'tank' },
  { label: '음극 슬리터', value: 'slitter' },
]

export const Multiple: Story = withSource<Story>(
  {
    parameters: {
      docs: {
        description: {
          story:
            '다중 선택에서 태그가 트리거 폭을 넘으면 들어가는 만큼만 노출하고 나머지는 `+N`으로 접는다. `+N`을 누르면 선택된 항목 전체를 목록으로 보여준다.',
        },
      },
    },
    render: () => ({
      components: { AppSelect },
      setup() {
        const narrowValue = ref(['coater', 'mixer', 'press', 'tank'])
        const wideValue = ref(['coater', 'mixer', 'press', 'tank'])
        return { equipmentOptions, narrowValue, wideValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:520px;">
          <AppSelect v-model="narrowValue" :options="equipmentOptions" label="설비명" multiple placeholder="검색" :width="200" />
          <AppSelect v-model="wideValue" :options="equipmentOptions" label="설비명" multiple placeholder="검색" :width="360" />
        </div>
      `,
    }),
  },
  `<AppSelect v-model="value" :options="options" label="설비명" multiple placeholder="검색" :width="200" />
<AppSelect v-model="value" :options="options" label="설비명" multiple placeholder="검색" :width="360" />`,
)
