import type { StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppCarousel } from '@/components/app'

import { withSource } from '../_utils'

type CarouselSample = {
  id: string
  label: string
  color: string
}

const items: CarouselSample[] = [
  { id: '1', label: 'Slide 1', color: '#4982d7' },
  { id: '2', label: 'Slide 2', color: '#f6b11b' },
  { id: '3', label: 'Slide 3', color: '#7eb14b' },
  { id: '4', label: 'Slide 4', color: '#e35e58' },
]

const slideStyle =
  'display: flex; align-items: center; justify-content: center; height: 100%; color: #fff; font-size: 24px; font-weight: 600;'

// AppCarousel은 generic 컴포넌트라 typeof AppCarousel이 ConcreteComponent 형식과 호환되지 않는다.
// Meta의 args 타입을 직접 명시해 우회한다.
type AppCarouselStoryArgs = {
  items: readonly CarouselSample[]
  itemKey?: (item: CarouselSample, index: number) => string | number
  height?: string
  initialIndex?: number
  arrow?: 'always' | 'hover' | 'never'
  indicatorPosition?: '' | 'none' | 'outside'
  autoplay?: boolean
  loop?: boolean
  interval?: number
  trigger?: 'click' | 'hover'
}

// AppCarousel은 generic 컴포넌트라 Meta<typeof AppCarousel>이 ConcreteComponent 형식과 호환되지 않는다.
// Meta 타입 annotation을 생략하고 args 타입만 Story에 직접 적용한다.
const meta = {
  title: 'App/AppCarousel',
  component: AppCarousel,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Element Plus Carousel을 감싼 앱 표준 캐러셀 컴포넌트',
      },
    },
  },
  argTypes: {
    items: { control: false, description: '슬라이드 데이터 배열' },
    itemKey: { control: false, description: '슬라이드 key 추출 함수 (미지정 시 index)' },
    height: {
      control: 'text',
      description: '캐러셀 높이',
      table: { defaultValue: { summary: '100%' } },
    },
    initialIndex: {
      control: 'number',
      description: '초기 활성 슬라이드 index',
      table: { defaultValue: { summary: '0' } },
    },
    arrow: {
      control: 'select',
      options: ['always', 'hover', 'never'],
      description: '좌우 화살표 표시 방식',
      table: { defaultValue: { summary: 'hover' } },
    },
    indicatorPosition: {
      control: 'select',
      options: ['', 'outside', 'none'],
      description: 'indicator 위치 (기본=내부)',
      table: { defaultValue: { summary: "''" } },
    },
    autoplay: {
      control: 'boolean',
      description: '자동 재생',
      table: { defaultValue: { summary: 'false' } },
    },
    loop: {
      control: 'boolean',
      description: '마지막 슬라이드 이후 처음으로 순환',
      table: { defaultValue: { summary: 'true' } },
    },
    interval: {
      control: 'number',
      description: '자동 재생 간격(ms)',
      table: { defaultValue: { summary: '3000' } },
    },
    trigger: {
      control: 'select',
      options: ['click', 'hover'],
      description: 'indicator 전환 트리거',
      table: { defaultValue: { summary: 'click' } },
    },
  },
}

export default meta

type Story = StoryObj<AppCarouselStoryArgs>

const basicSource = `<AppCarousel
  :items="items"
  :item-key="(item) => item.id"
  height="240px"
>
  <template #default="{ item }">
    <div :style="\`background: \${item.color}\`">{{ item.label }}</div>
  </template>
</AppCarousel>`

export const Default: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppCarousel },
      setup() {
        return { args, items, slideStyle }
      },
      template: `
        <div style="width: 480px;">
          <AppCarousel v-bind="args" :items="items" :item-key="(item) => item.id">
            <template #default="{ item }">
              <div :style="slideStyle + 'background:' + item.color">{{ item.label }}</div>
            </template>
          </AppCarousel>
        </div>
      `,
    }),
    args: {
      items,
      height: '240px',
      initialIndex: 0,
      arrow: 'hover',
      indicatorPosition: '',
      autoplay: false,
      loop: true,
      interval: 3000,
      trigger: 'click',
    },
  },
  basicSource,
)

export const ArrowAlways: Story = withSource<Story>(
  {
    ...Default,
    args: { ...Default.args, arrow: 'always' },
  },
  basicSource.replace('height="240px"', 'arrow="always"\n  height="240px"'),
)

export const IndicatorOutside: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppCarousel },
      setup() {
        return { args, items, slideStyle }
      },
      template: `
        <div style="width: 480px; padding-bottom: 32px;">
          <AppCarousel v-bind="args" :items="items" :item-key="(item) => item.id">
            <template #default="{ item }">
              <div :style="slideStyle + 'background:' + item.color">{{ item.label }}</div>
            </template>
          </AppCarousel>
        </div>
      `,
    }),
    args: { ...Default.args, indicatorPosition: 'outside' },
  },
  basicSource.replace('height="240px"', 'indicator-position="outside"\n  height="240px"'),
)

export const NoIndicator: Story = withSource<Story>(
  {
    ...Default,
    args: { ...Default.args, arrow: 'always', indicatorPosition: 'none' },
  },
  basicSource.replace(
    'height="240px"',
    'arrow="always"\n  indicator-position="none"\n  height="240px"',
  ),
)

export const Autoplay: Story = withSource<Story>(
  {
    ...Default,
    args: { ...Default.args, autoplay: true, interval: 2000 },
  },
  basicSource.replace('height="240px"', 'autoplay\n  :interval="2000"\n  height="240px"'),
)

export const CustomControls: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppCarousel },
      setup() {
        const carouselRef = ref<{
          next: () => void
          prev: () => void
          setActiveItem: (index: number | string) => void
        }>()
        const activeIndex = ref(0)

        function handleChange(index: number) {
          activeIndex.value = index
        }

        return { args, items, slideStyle, carouselRef, activeIndex, handleChange }
      },
      template: `
        <div style="width: 480px; display: flex; flex-direction: column; gap: 12px;">
          <AppCarousel
            ref="carouselRef"
            v-bind="args"
            :items="items"
            :item-key="(item) => item.id"
            @change="handleChange"
          >
            <template #default="{ item }">
              <div :style="slideStyle + 'background:' + item.color">{{ item.label }}</div>
            </template>
          </AppCarousel>

          <div style="display: flex; align-items: center; justify-content: center; gap: 12px;">
            <button type="button" @click="carouselRef?.prev()" style="padding: 6px 12px;">이전</button>
            <span style="color: #555;">{{ activeIndex + 1 }} / {{ items.length }}</span>
            <button type="button" @click="carouselRef?.next()" style="padding: 6px 12px;">다음</button>
          </div>
        </div>
      `,
    }),
    args: { ...Default.args, arrow: 'never', indicatorPosition: 'none' },
    parameters: {
      docs: {
        description: {
          story:
            '외부 컨트롤로 캐러셀을 제어하는 패턴. ref로 prev/next/setActiveItem 호출하고 @change 이벤트로 현재 index 추적',
        },
      },
    },
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppCarousel } from '@/components/app'

const carouselRef = ref<{
  next: () => void
  prev: () => void
  setActiveItem: (index: number | string) => void
}>()
const activeIndex = ref(0)

function handleChange(index: number) {
  activeIndex.value = index
}
</script>

<template>
  <AppCarousel
    ref="carouselRef"
    :items="items"
    :item-key="(item) => item.id"
    arrow="never"
    indicator-position="none"
    @change="handleChange"
  >
    <template #default="{ item }">
      <div :style="\`background: \${item.color}\`">{{ item.label }}</div>
    </template>
  </AppCarousel>

  <div>
    <button @click="carouselRef?.prev()">이전</button>
    <span>{{ activeIndex + 1 }} / {{ items.length }}</span>
    <button @click="carouselRef?.next()">다음</button>
  </div>
</template>`,
)
