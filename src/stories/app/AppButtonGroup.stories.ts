import type { StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppButtonGroup } from '@/components/app'

import { withSource } from '../_utils'

type ButtonGroupItem = {
  label: string
  value: string
  disabled?: boolean
}

// AppButtonGroup은 generic 컴포넌트라 Meta<typeof AppButtonGroup>이 ConcreteComponent 형식과 호환되지 않는다.
// Meta 타입 annotation을 생략하고 args 타입만 Story에 직접 적용한다.
type AppButtonGroupStoryArgs = {
  modelValue: string
  items: ButtonGroupItem[]
  disabled?: boolean
  fullWidth?: boolean
  width?: number | string
}

const options: ButtonGroupItem[] = [
  { label: '일별', value: 'daily' },
  { label: '주별', value: 'weekly' },
  { label: '월별', value: 'monthly' },
]

const meta = {
  title: 'App/AppButtonGroup',
  component: AppButtonGroup,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Figma Tab_etc 기준의 앱 표준 버튼 그룹',
      },
    },
  },
  argTypes: {
    disabled: { control: 'boolean' },
    fullWidth: { control: 'boolean' },
    width: { control: 'text' },
  },
  args: {
    modelValue: 'daily',
    items: options,
    disabled: false,
    fullWidth: false,
    width: 224,
  },
}

export default meta

type Story = StoryObj<AppButtonGroupStoryArgs>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppButtonGroup },
      setup() {
        const selected = ref('daily')

        return { args, options, selected }
      },
      template: `
        <AppButtonGroup
          v-model="selected"
          :items="options"
          :disabled="args.disabled"
          :full-width="args.fullWidth"
          :width="args.width"
        />
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppButtonGroup } from '@/components/app'

const selected = ref('daily')
const options = [
  { label: '일별', value: 'daily' },
  { label: '주별', value: 'weekly' },
  { label: '월별', value: 'monthly' },
]
</script>

<template>
  <AppButtonGroup v-model="selected" :items="options" :width="224" />
</template>`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButtonGroup },
      setup() {
        const daily = ref('daily')
        const weekly = ref('weekly')
        const disabled = ref('monthly')
        const disabledOptions = [
          { label: '일별', value: 'daily' },
          { label: '주별', value: 'weekly', disabled: true },
          { label: '월별', value: 'monthly' },
        ]

        return { daily, weekly, disabled, options, disabledOptions }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; align-items:flex-start;">
          <AppButtonGroup v-model="daily" :items="options" :width="224" />
          <AppButtonGroup v-model="weekly" :items="options" :width="224" />
          <AppButtonGroup v-model="disabled" :items="disabledOptions" :width="224" />
          <AppButtonGroup v-model="daily" :items="options" :width="224" disabled />
        </div>
      `,
    }),
  },
  `<AppButtonGroup v-model="selected" :items="options" :width="224" />
<AppButtonGroup v-model="selected" :items="options" :width="224" disabled />`,
)
