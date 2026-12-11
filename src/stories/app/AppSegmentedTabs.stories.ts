import type { StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppSegmentedTabs } from '@/components/app'

import { withSource } from '../_utils'

type SegmentedTabItem = {
  label: string
  value: string
  disabled?: boolean
}

// AppSegmentedTabs는 generic 컴포넌트라 Meta<typeof AppSegmentedTabs>가 ConcreteComponent 형식과 호환되지 않는다.
// Meta 타입 annotation을 생략하고 args 타입만 Story에 직접 적용한다.
type AppSegmentedTabsStoryArgs = {
  modelValue: string
  items: SegmentedTabItem[]
  shape?: 'rounded' | 'pill'
  stretch?: boolean
}

const tabItems: SegmentedTabItem[] = [
  { label: 'Exploration', value: 'exploration' },
  { label: 'Statistics', value: 'statistics' },
  { label: 'History', value: 'history' },
  { label: 'Info', value: 'info' },
]

const periodItems: SegmentedTabItem[] = [
  { label: '1일', value: '1d' },
  { label: '5일', value: '5d' },
  { label: '1개월', value: '1m' },
  { label: '3개월', value: '3m' },
  { label: '1년', value: '1y' },
  { label: '5년', value: '5y' },
]

const metricItems: SegmentedTabItem[] = [
  { label: 'Velocity', value: 'velocity' },
  { label: 'Temperature', value: 'temperature' },
  { label: 'Current', value: 'current' },
]

const meta = {
  title: 'App/AppSegmentedTabs',
  component: AppSegmentedTabs,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Pill 형태의 세그먼트 탭. 라디오 선택과 같이 단일 값을 선택하는 영역에 사용한다.',
      },
    },
  },
  argTypes: {
    modelValue: { control: false, description: '현재 선택된 값' },
    items: { control: false, description: '탭 목록 (`label`, `value`, `disabled?`)' },
    shape: {
      control: 'inline-radio',
      options: ['rounded', 'pill'],
      description: '모서리 반경 모양',
      table: {
        type: { summary: "'rounded' | 'pill'" },
        defaultValue: { summary: 'rounded' },
      },
    },
    stretch: {
      control: 'boolean',
      description: '부모 너비에 맞춰 균등 분할',
      table: { defaultValue: { summary: 'false' } },
    },
  },
}

export default meta

type Story = StoryObj<AppSegmentedTabsStoryArgs>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppSegmentedTabs },
      setup() {
        const selected = ref(args.modelValue)
        return { args, selected, tabItems }
      },
      template: `
        <div style="display:flex; align-items:center; min-height:48px;">
          <AppSegmentedTabs
            v-bind="args"
            v-model="selected"
            :items="tabItems"
          />
        </div>
      `,
    }),
    args: {
      modelValue: 'statistics',
      items: tabItems,
      shape: 'rounded',
      stretch: false,
    },
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppSegmentedTabs } from '@/components/app'

const selected = ref('statistics')
const items = [
  { label: 'Exploration', value: 'exploration' },
  { label: 'Statistics', value: 'statistics' },
  { label: 'History', value: 'history' },
  { label: 'Info', value: 'info' },
]
</script>

<template>
  <AppSegmentedTabs v-model="selected" :items="items" />
</template>`,
)

export const Shapes: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppSegmentedTabs },
      setup() {
        const rounded = ref('statistics')
        const pill = ref('velocity')
        return { rounded, pill, tabItems, metricItems }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:24px; align-items:flex-start;">
          <div>
            <div style="margin-bottom:8px; font-size:12px; color:#777;">shape="rounded" (기본)</div>
            <AppSegmentedTabs v-model="rounded" :items="tabItems" />
          </div>
          <div>
            <div style="margin-bottom:8px; font-size:12px; color:#777;">shape="pill"</div>
            <AppSegmentedTabs v-model="pill" :items="metricItems" shape="pill" />
          </div>
        </div>
      `,
    }),
    args: {
      modelValue: 'statistics',
      items: tabItems,
    },
  },
  `<!-- shape="rounded" (기본) -->
<AppSegmentedTabs v-model="selected" :items="items" />

<!-- shape="pill" -->
<AppSegmentedTabs v-model="selected" :items="items" shape="pill" />`,
)

export const Stretch: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppSegmentedTabs },
      setup() {
        const hug = ref('1d')
        const stretch = ref('1d')
        return { hug, stretch, periodItems }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:24px;">
          <div>
            <div style="margin-bottom:8px; font-size:12px; color:#777;">기본 (콘텐츠 크기)</div>
            <div style="width:480px;">
              <AppSegmentedTabs v-model="hug" :items="periodItems" />
            </div>
          </div>
          <div>
            <div style="margin-bottom:8px; font-size:12px; color:#777;">stretch (부모 너비 균등 분할)</div>
            <div style="width:480px;">
              <AppSegmentedTabs v-model="stretch" :items="periodItems" stretch />
            </div>
          </div>
        </div>
      `,
    }),
    args: {
      modelValue: '1d',
      items: periodItems,
    },
  },
  `<!-- 기본: 콘텐츠 크기로 hug -->
<AppSegmentedTabs v-model="selected" :items="items" />

<!-- stretch: 부모 너비에 맞춰 균등 분할 -->
<AppSegmentedTabs v-model="selected" :items="items" stretch />`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppSegmentedTabs },
      setup() {
        const selected = ref('statistics')
        const disabledItems: SegmentedTabItem[] = [
          { label: 'Exploration', value: 'exploration' },
          { label: 'Statistics', value: 'statistics' },
          { label: 'History', value: 'history', disabled: true },
          { label: 'Info', value: 'info', disabled: true },
        ]
        return { selected, disabledItems }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div style="font-size:12px; color:#777;">
            기본 / Hover / Selected / Disabled — 마우스를 올려 hover 상태를 확인하세요.
          </div>
          <AppSegmentedTabs v-model="selected" :items="disabledItems" />
        </div>
      `,
    }),
    args: {
      modelValue: 'statistics',
      items: tabItems,
    },
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppSegmentedTabs } from '@/components/app'

const selected = ref('statistics')
const items = [
  { label: 'Exploration', value: 'exploration' },
  { label: 'Statistics', value: 'statistics' },
  { label: 'History', value: 'history', disabled: true },
  { label: 'Info', value: 'info', disabled: true },
]
</script>

<template>
  <AppSegmentedTabs v-model="selected" :items="items" />
</template>`,
)
