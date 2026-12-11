import type { Meta, StoryObj } from '@storybook/vue3-vite'

import { AppTree } from '@/components/app'

import { withSource } from '../_utils'

const data = [
  {
    id: 'electrode',
    label: '전극(샵)',
    children: [
      {
        id: 'anode',
        label: '양극',
        children: [
          {
            id: 'process-1',
            label: '공정명1',
            children: [
              { id: 'facility-1', label: '설비1' },
              { id: 'facility-2', label: '설비2' },
            ],
          },
          {
            id: 'process-2',
            label: '공정명2',
          },
        ],
      },
      {
        id: 'cathode',
        label: '음극',
      },
    ],
  },
  {
    id: 'assembly',
    label: '조립(샵)',
    children: [
      {
        id: 'assembly-anode',
        label: '양극',
        children: [
          {
            id: 'assembly-process-1',
            label: '공정명1',
            children: [{ id: 'assembly-facility-1', label: '설비' }],
          },
        ],
      },
    ],
  },
]

const meta = {
  title: 'App/AppTree',
  component: AppTree,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Element Plus Tree를 감싼 앱 표준 트리 컴포넌트',
      },
    },
  },
  argTypes: {
    data: { control: false, description: '트리 노드 배열' },
    nodeKey: { control: 'text', description: '노드 고유 키 필드명' },
    labelKey: { control: 'text', description: '라벨 필드명' },
    childrenKey: { control: 'text', description: '자식 필드명' },
    defaultExpandedKeys: { control: false, description: '기본 확장 노드 키 목록' },
    expandOnClickNode: { control: 'boolean', description: '노드 클릭 시 expand 여부' },
    highlightCurrent: { control: 'boolean', description: '현재 노드 highlight 여부' },
    indent: {
      control: { type: 'number', min: 12, max: 32, step: 4 },
      description: 'depth 간 들여쓰기 값',
    },
  },
} satisfies Meta<typeof AppTree>

export default meta

type Story = StoryObj<typeof meta>

export const Basic: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppTree },
      setup() {
        return { args }
      },
      template: `
        <div style="width: 320px; padding: 16px; background: #fff; border: 1px solid #dfdfdf; border-radius: 8px;">
          <AppTree v-bind="args" />
        </div>
      `,
    }),
    args: {
      data: [...data],
      defaultExpandedKeys: ['electrode', 'anode', 'process-1'],
      expandOnClickNode: false,
      highlightCurrent: true,
      indent: 20,
    },
  },
  `<AppTree
  :data="data"
  :default-expanded-keys="['electrode', 'anode', 'process-1']"
  highlight-current
  :indent="20"
/>`,
)

export const CustomNode: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppTree },
      setup() {
        return { args }
      },
      template: `
        <div style="width: 320px; padding: 16px; background: #fff; border: 1px solid #dfdfdf; border-radius: 8px;">
          <AppTree v-bind="args">
            <template #default="{ data }">
              <div style="display:flex; align-items:center; gap:8px; min-height:24px;">
                <span style="width:8px; height:8px; border-radius:999px; background:#09c26a; flex:0 0 auto;" />
                <span style="font-size:12px; line-height:1; color:#555;">{{ data.label }}</span>
              </div>
            </template>
          </AppTree>
        </div>
      `,
    }),
    args: {
      data: [...data],
      defaultExpandedKeys: ['electrode', 'anode', 'process-1'],
      expandOnClickNode: false,
      highlightCurrent: true,
      indent: 20,
    },
  },
  `<!-- default 슬롯으로 노드 렌더 커스터마이즈 -->
<AppTree :data="data" highlight-current :indent="20">
  <template #default="{ data }">
    <div style="display:flex; align-items:center; gap:8px;">
      <span class="status-dot" />
      <span>{{ data.label }}</span>
    </div>
  </template>
</AppTree>`,
)
