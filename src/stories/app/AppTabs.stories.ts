import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppTabs } from '@/components/app'

import { withSource } from '../_utils'

const items = [
  { label: '설비목록', name: 'facility' },
  { label: '즐겨찾기', name: 'favorites' },
] as const

const meta = {
  title: 'App/AppTabs',
  component: AppTabs,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Element Plus Tabs를 감싼 앱 표준 탭 컴포넌트',
      },
    },
  },
  argTypes: {
    modelValue: {
      control: false,
      description: '현재 활성 탭 이름',
    },
    items: {
      control: false,
      description: '탭 목록',
    },
    stretch: {
      control: 'boolean',
      description: '탭을 가로 너비에 맞춰 확장',
      table: { defaultValue: { summary: 'false' } },
    },
  },
} satisfies Meta<typeof AppTabs>

export default meta

type Story = StoryObj<typeof meta>

export const Variants: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppTabs },
      setup() {
        const activeTab = ref(args.modelValue)
        return { args, activeTab, items }
      },
      template: `
        <div style="width: 360px; padding: 24px; background: #fff; border: 1px solid #dfdfdf; border-radius: 8px;">
          <AppTabs v-bind="args" v-model="activeTab" :items="items">
            <template #facility>
              <div style="min-height: 120px; color: #555;">설비목록 영역</div>
            </template>
            <template #favorites>
              <div style="min-height: 120px; color: #555;">즐겨찾기 영역</div>
            </template>
          </AppTabs>
        </div>
      `,
    }),
    args: {
      modelValue: 'facility',
      items: [...items],
      stretch: false,
    },
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppTabs } from '@/components/app'

const activeTab = ref('facility')
const items = [
  { label: '설비목록', name: 'facility' },
  { label: '즐겨찾기', name: 'favorites' },
]
</script>

<template>
  <AppTabs v-model="activeTab" :items="items">
    <template #facility>
      <div>설비목록 영역</div>
    </template>
    <template #favorites>
      <div>즐겨찾기 영역</div>
    </template>
  </AppTabs>
</template>`,
)

export const Stretch: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppTabs },
      setup() {
        const activeTab = ref(args.modelValue)
        return { args, activeTab, items }
      },
      template: `
        <div style="width: 360px; padding: 24px; background: #fff; border: 1px solid #dfdfdf; border-radius: 8px;">
          <AppTabs v-bind="args" v-model="activeTab" :items="items">
            <template #facility>
              <div style="min-height: 120px; color: #555;">설비목록 영역</div>
            </template>
            <template #favorites>
              <div style="min-height: 120px; color: #555;">즐겨찾기 영역</div>
            </template>
          </AppTabs>
        </div>
      `,
    }),
    args: {
      modelValue: 'facility',
      items: [...items],
      stretch: true,
    },
  },
  `<!-- stretch=true: 탭을 부모 너비에 균등 분할 -->
<AppTabs v-model="activeTab" :items="items" stretch>
  <template #facility>설비목록 영역</template>
  <template #favorites>즐겨찾기 영역</template>
</AppTabs>`,
)
