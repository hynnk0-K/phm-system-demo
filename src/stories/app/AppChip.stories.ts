import type { Meta, StoryObj } from '@storybook/vue3-vite'

import { AppChip } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppChip',
  component: AppChip,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: '상태값과 필터 표현에 사용하는 앱 표준 칩 컴포넌트',
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    variant: {
      control: 'inline-radio',
      options: ['normal', 'warning', 'alert', 'offline', 'info'],
      table: {
        type: { summary: "'normal' | 'warning' | 'alert' | 'offline' | 'info'" },
        defaultValue: { summary: 'normal' },
      },
    },
    active: { control: 'boolean' },
  },
  args: {
    label: '정상',
    variant: 'normal',
    active: true,
  },
} satisfies Meta<typeof AppChip>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppChip },
      setup() {
        return { args }
      },
      template: `
        <div style="display:flex; align-items:center; gap:12px; min-height:40px;">
          <AppChip :variant="args.variant" :active="args.active" :label="args.label" />
        </div>
      `,
    }),
  },
  `<AppChip variant="normal" label="정상" :active="true" />`,
)

export const Variants: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppChip },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; align-items:flex-start;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <AppChip variant="normal">정상</AppChip>
            <AppChip variant="warning">주의</AppChip>
            <AppChip variant="alert">경고</AppChip>
            <AppChip variant="offline">오프라인</AppChip>
            <AppChip variant="info">정보</AppChip>
          </div>
        </div>
      `,
    }),
  },
  `<AppChip variant="normal">정상</AppChip>
<AppChip variant="warning">주의</AppChip>
<AppChip variant="alert">경고</AppChip>
<AppChip variant="offline">오프라인</AppChip>
<AppChip variant="info">정보</AppChip>`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppChip },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; align-items:flex-start;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <AppChip variant="normal" :active="true">정상</AppChip>
            <AppChip variant="warning" :active="true">주의</AppChip>
            <AppChip variant="alert" :active="true">경고</AppChip>
            <AppChip variant="offline" :active="true">오프라인</AppChip>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <AppChip variant="normal" :active="false">정상</AppChip>
            <AppChip variant="warning" :active="false">주의</AppChip>
            <AppChip variant="alert" :active="false">경고</AppChip>
            <AppChip variant="offline" :active="false">오프라인</AppChip>
          </div>
        </div>
      `,
    }),
  },
  `<!-- active=true: 활성 상태 -->
<AppChip variant="normal" :active="true">정상</AppChip>
<AppChip variant="warning" :active="true">주의</AppChip>

<!-- active=false: 비활성 상태 -->
<AppChip variant="normal" :active="false">정상</AppChip>
<AppChip variant="warning" :active="false">주의</AppChip>`,
)
