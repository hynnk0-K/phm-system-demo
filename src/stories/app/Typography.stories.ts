import type { Meta, StoryObj } from '@storybook/vue3-vite'

import { Typography } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/Typography',
  component: Typography,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          '앱 표준 텍스트 컴포넌트. variant로 타이포그래피 토큰을 적용하고 ellipsis, color 등 부가 옵션을 지원한다.',
      },
    },
  },
  argTypes: {
    variant: {
      control: 'select',
      options: [
        'display-lg',
        'display-md',
        'display-sm',
        'headline-lg',
        'headline-md',
        'headline-sm',
        'title-lg',
        'title-md',
        'title-sm',
        'body-lg-b',
        'body-lg-sb',
        'body-lg-m',
        'body-lg-r',
        'body-md-b',
        'body-md-sb',
        'body-md-m',
        'body-md-r',
        'body-sm-b',
        'body-sm-sb',
        'body-sm-m',
        'body-sm-r',
        'body-xs-b',
        'body-xs-m',
        'body-xs-r',
        'label-lg-b',
        'label-lg-sb',
        'label-lg-m',
        'label-lg-r',
        'label-md-b',
        'label-md-sb',
        'label-md-m',
        'label-md-r',
        'label-sm-b',
        'label-sm-r',
      ],
    },
    ellipsis: {
      control: 'boolean',
      description: '텍스트가 넘칠 경우 말줄임(...) 처리',
      table: { defaultValue: { summary: 'false' } },
    },
    color: { control: 'color' },
  },
  args: {
    variant: 'body-md-r',
    ellipsis: false,
  },
} satisfies Meta<typeof Typography>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { Typography },
      setup() {
        return { args }
      },
      template: `
        <Typography :variant="args.variant" :color="args.color" :ellipsis="args.ellipsis">
          빠른 갈색 여우가 게으른 개를 뛰어넘습니다
        </Typography>
      `,
    }),
  },
  `<Typography variant="body-md-r">
  빠른 갈색 여우가 게으른 개를 뛰어넘습니다
</Typography>`,
)

export const Variants: Story = withSource<Story>(
  {
    render: () => ({
      components: { Typography },
      template: `
        <div style="display:flex; flex-direction:column; gap:24px;">
          <div style="display:flex; flex-direction:column; gap:8px;">
            <Typography variant="body-xs-r" color="var(--color-neutral-gray-400)">Display</Typography>
            <Typography variant="display-lg">Display Large</Typography>
            <Typography variant="display-md">Display Medium</Typography>
            <Typography variant="display-sm">Display Small</Typography>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <Typography variant="body-xs-r" color="var(--color-neutral-gray-400)">Headline</Typography>
            <Typography variant="headline-lg">Headline Large</Typography>
            <Typography variant="headline-md">Headline Medium</Typography>
            <Typography variant="headline-sm">Headline Small</Typography>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <Typography variant="body-xs-r" color="var(--color-neutral-gray-400)">Title</Typography>
            <Typography variant="title-lg">Title Large</Typography>
            <Typography variant="title-md">Title Medium</Typography>
            <Typography variant="title-sm">Title Small</Typography>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <Typography variant="body-xs-r" color="var(--color-neutral-gray-400)">Body</Typography>
            <Typography variant="body-lg-b">Body Large Bold</Typography>
            <Typography variant="body-lg-r">Body Large Regular</Typography>
            <Typography variant="body-md-b">Body Medium Bold</Typography>
            <Typography variant="body-md-r">Body Medium Regular</Typography>
            <Typography variant="body-sm-b">Body Small Bold</Typography>
            <Typography variant="body-sm-r">Body Small Regular</Typography>
            <Typography variant="body-xs-b">Body XSmall Bold</Typography>
            <Typography variant="body-xs-r">Body XSmall Regular</Typography>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <Typography variant="body-xs-r" color="var(--color-neutral-gray-400)">Label</Typography>
            <Typography variant="label-lg-b">Label Large Bold</Typography>
            <Typography variant="label-lg-r">Label Large Regular</Typography>
            <Typography variant="label-md-b">Label Medium Bold</Typography>
            <Typography variant="label-md-r">Label Medium Regular</Typography>
            <Typography variant="label-sm-b">Label Small Bold</Typography>
            <Typography variant="label-sm-r">Label Small Regular</Typography>
          </div>
        </div>
      `,
    }),
  },
  `<!-- Display / Headline / Title / Body / Label 계열 -->
<Typography variant="display-lg">Display Large</Typography>
<Typography variant="headline-lg">Headline Large</Typography>
<Typography variant="title-lg">Title Large</Typography>
<Typography variant="body-md-r">Body Medium Regular</Typography>
<Typography variant="label-lg-b">Label Large Bold</Typography>`,
)

export const Ellipsis: Story = withSource<Story>(
  {
    render: () => ({
      components: { Typography },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div style="display:flex; flex-direction:column; gap:4px;">
            <Typography variant="body-xs-r" color="var(--color-neutral-gray-400)">ellipsis 미적용 — 텍스트가 컨테이너를 넘침</Typography>
            <div style="width:200px; border:1px dashed #ccc; padding:4px 8px;">
              <Typography variant="body-md-r">
                이름이 매우 길어서 컨테이너를 벗어나는 텍스트 예시입니다
              </Typography>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            <Typography variant="body-xs-r" color="var(--color-neutral-gray-400)">ellipsis 적용 — 넘치는 텍스트를 ... 처리</Typography>
            <div style="width:200px; border:1px dashed #ccc; padding:4px 8px;">
              <Typography variant="body-md-r" ellipsis>
                이름이 매우 길어서 컨테이너를 벗어나는 텍스트 예시입니다
              </Typography>
            </div>
          </div>
        </div>
      `,
    }),
  },
  `<!-- ellipsis 미적용: 컨테이너를 넘침 -->
<Typography variant="body-md-r">긴 텍스트...</Typography>

<!-- ellipsis 적용: 넘치는 부분 ... 처리 -->
<Typography variant="body-md-r" ellipsis>긴 텍스트...</Typography>`,
)
