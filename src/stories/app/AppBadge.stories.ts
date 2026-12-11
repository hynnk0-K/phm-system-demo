import type { Meta, StoryObj } from '@storybook/vue3-vite'

import { AppBadge } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppBadge',
  component: AppBadge,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: '테이블과 카드 내부의 상태 라벨에 사용하는 앱 표준 배지 컴포넌트',
      },
    },
  },
  argTypes: {
    label: {
      control: 'text',
    },
    variant: {
      control: 'inline-radio',
      options: ['normal', 'warning', 'alert', 'offline', 'info'],
      table: {
        type: {
          summary: "'normal' | 'warning' | 'alert' | 'offline' | 'info'",
        },
        defaultValue: {
          summary: 'normal',
        },
      },
    },
  },
  args: {
    label: '정상',
    variant: 'normal',
  },
} satisfies Meta<typeof AppBadge>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppBadge },
      setup() {
        return { args }
      },
      template: `
        <div style="display:flex; align-items:center; gap:12px; min-height:32px;">
          <AppBadge :variant="args.variant" :label="args.label" />
        </div>
      `,
    }),
  },
  `<AppBadge variant="normal" label="정상" />`,
)

export const Tones: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppBadge },
      template: `
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <AppBadge variant="warning">주의</AppBadge>
          <AppBadge variant="normal">정상</AppBadge>
          <AppBadge variant="alert">경고</AppBadge>
          <AppBadge variant="info">정보</AppBadge>
          <AppBadge variant="offline">오프라인</AppBadge>
        </div>
      `,
    }),
  },
  `<AppBadge variant="warning">주의</AppBadge>
<AppBadge variant="normal">정상</AppBadge>
<AppBadge variant="alert">경고</AppBadge>
<AppBadge variant="info">정보</AppBadge>
<AppBadge variant="offline">오프라인</AppBadge>`,
)

export const InTableContext: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppBadge },
      template: `
        <div
          style="
            display:grid;
            grid-template-columns: 120px 120px 120px;
            gap:12px;
            padding:16px;
            background:var(--color-neutral-white);
            border:1px solid var(--color-neutral-gray-300);
            border-radius:8px;
          "
        >
          <AppBadge variant="normal">정상</AppBadge>
          <AppBadge variant="warning">주의</AppBadge>
          <AppBadge variant="alert">경고</AppBadge>
        </div>
      `,
    }),
  },
  `<!-- 테이블 셀 내부에서 사용 -->
<AppBadge variant="normal">정상</AppBadge>
<AppBadge variant="warning">주의</AppBadge>
<AppBadge variant="alert">경고</AppBadge>`,
)
