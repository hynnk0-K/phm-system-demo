import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppTreeSelect } from '@/components/app'
import type { AppTreeSelectNode } from '@/components/app/AppTreeSelect.vue'

import { withSource } from '../_utils'

// 설비 > 진단타입 > 태그(센서) 3단 트리
const data: AppTreeSelectNode[] = [
  {
    id: 'equipment-1',
    label: '음극 슬러리 탱크 #1',
    children: [
      {
        id: 'diag-stp',
        label: '상태 파라미터',
        children: [
          { id: 1, label: '인버터 전류 값' },
          { id: 2, label: '인버터 운전 주파수' },
        ],
      },
      {
        id: 'diag-ecm',
        label: '전장품 파라미터',
        children: [
          { id: 3, label: '인버터 피드백 주파수' },
          { id: 4, label: '부하 이상 상승 경고' },
          { id: 5, label: '인버터 1 지령 주파수' },
        ],
      },
    ],
  },
]

const meta = {
  title: 'App/AppTreeSelect',
  component: AppTreeSelect,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Element Plus TreeSelect를 감싼 앱 표준 트리 선택 컴포넌트.',
      },
    },
  },
  argTypes: {
    modelValue: { control: false, description: '선택값. multiple이면 노드 키 배열' },
    data: { control: false, description: '트리 노드 배열' },
    nodeKey: { control: 'text', description: '노드 고유 키 필드명' },
    labelKey: { control: 'text', description: '라벨 필드명' },
    childrenKey: { control: 'text', description: '자식 필드명' },
    label: { control: 'text', description: '상단 라벨 텍스트' },
    placeholder: { control: 'text', description: 'placeholder 텍스트' },
    emptyText: { control: 'text', description: '데이터가 없을 때 문구' },
    width: { control: 'number', description: '고정 너비' },
    fullWidth: { control: 'boolean', description: '부모 컨테이너 너비를 모두 사용' },
    searchable: { control: 'boolean', description: '드롭다운 상단 검색 입력 노출' },
    leafOnly: { control: 'boolean', description: '자식이 있는 노드는 선택 불가(펼침만)' },
    multiple: { control: 'boolean', description: '다중 선택' },
    tagWithParent: { control: 'boolean', description: '태그/+N 목록에 부모 라벨을 앞에 붙임' },
    disabled: { control: 'boolean', description: '비활성화 상태' },
  },
} satisfies Meta<typeof AppTreeSelect>

export default meta

type Story = StoryObj<typeof meta>

export const Basic: Story = withSource<Story>(
  {
    args: { data },
    render: (args) => ({
      components: { AppTreeSelect },
      setup() {
        const value = ref<string | number>(2)
        return { args, value }
      },
      template: `
        <div style="width:520px;">
          <AppTreeSelect v-bind="args" v-model="value" label="진단타입" :width="320" leaf-only />
        </div>
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppTreeSelect } from '@/components/app'

const value = ref(2)
</script>

<template>
  <AppTreeSelect v-model="value" :data="data" label="진단타입" :width="320" leaf-only />
</template>`,
)

export const Multiple: Story = withSource<Story>(
  {
    args: { data },
    parameters: {
      docs: {
        description: {
          story:
            '다중 선택은 선택값을 태그로 쌓는다. 태그가 트리거 폭을 넘으면 들어가는 만큼만 노출하고 나머지는 `+N`으로 접으며, `+N`을 누르면 선택된 항목 전체를 목록으로 보여준다.',
        },
      },
    },
    render: (args) => ({
      components: { AppTreeSelect },
      setup() {
        const narrowValue = ref<Array<string | number>>([1, 2, 3, 4])
        const wideValue = ref<Array<string | number>>([1, 2, 3, 4])
        return { args, narrowValue, wideValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:560px;">
          <AppTreeSelect v-bind="args" v-model="narrowValue" label="진단타입" :width="280" multiple leaf-only :searchable="false" />
          <AppTreeSelect v-bind="args" v-model="wideValue" label="진단타입" :width="480" multiple leaf-only :searchable="false" />
        </div>
      `,
    }),
  },
  `<AppTreeSelect v-model="value" :data="data" label="진단타입" :width="280" multiple leaf-only :searchable="false" />
<AppTreeSelect v-model="value" :data="data" label="진단타입" :width="480" multiple leaf-only :searchable="false" />`,
)

export const TagWithParent: Story = withSource<Story>(
  {
    name: 'Tag With Parent',
    args: { data },
    parameters: {
      docs: {
        description: {
          story:
            '`tagWithParent`를 켜면 태그와 `+N` 목록에만 부모 라벨이 붙는다. 트리 행은 계층으로 구분되지만 태그는 단독으로 읽히기 때문이다. (트리 행 라벨은 그대로다)',
        },
      },
    },
    render: (args) => ({
      components: { AppTreeSelect },
      setup() {
        const plainValue = ref<Array<string | number>>([2, 3])
        const withParentValue = ref<Array<string | number>>([2, 3])
        return { args, plainValue, withParentValue }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:560px;">
          <AppTreeSelect v-bind="args" v-model="plainValue" label="기본" :width="480" multiple leaf-only :searchable="false" />
          <AppTreeSelect v-bind="args" v-model="withParentValue" label="tagWithParent" :width="480" multiple leaf-only :searchable="false" tag-with-parent />
        </div>
      `,
    }),
  },
  `<!-- 태그: 인버터 운전 주파수 -->
<AppTreeSelect v-model="value" :data="data" :width="480" multiple leaf-only />

<!-- 태그: 상태 파라미터 - 인버터 운전 주파수 -->
<AppTreeSelect v-model="value" :data="data" :width="480" multiple leaf-only tag-with-parent />`,
)
