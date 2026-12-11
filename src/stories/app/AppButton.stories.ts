import type { Meta, StoryObj } from '@storybook/vue3-vite'

import { AppButton, Icon } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppButton',
  component: AppButton,
  tags: ['autodocs'],
  parameters: {
    actions: {
      handles: ['click'],
    },
    docs: {
      description: {
        component: 'Figma 버튼 기준으로 정리한 앱 표준 버튼',
      },
    },
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['fill', 'line', 'ghost', 'text', 'wide'],
      table: {
        type: { summary: "'fill' | 'line' | 'ghost' | 'text' | 'wide'" },
        defaultValue: { summary: 'fill' },
      },
    },
    size: {
      control: 'inline-radio',
      options: ['xl', 'md', 'sm', 'xs'],
      table: {
        type: { summary: "'xl' | 'md' | 'sm' | 'xs'" },
        defaultValue: { summary: 'md' },
      },
    },
    tone: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'danger'],
      table: {
        type: { summary: "'primary' | 'secondary' | 'danger'" },
        defaultValue: { summary: 'primary' },
      },
    },
    nativeType: {
      control: 'inline-radio',
      options: ['button', 'submit', 'reset'],
    },
    circle: {
      control: 'boolean',
      description: '원형 버튼 여부',
    },
    width: {
      control: 'number',
      description: '버튼 너비(px)',
    },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    color: {
      control: 'color',
      description: '버튼 주색을 덮어쓴다.',
    },
    fullWidth: {
      control: 'boolean',
      description: '버튼을 부모 너비에 꽉 차게 표시한다. width prop보다 우선 적용된다.',
    },
  },
  args: {
    variant: 'fill',
    size: 'md',
    tone: 'primary',
    nativeType: 'button',
    circle: false,
    disabled: false,
    loading: false,
    color: undefined,
    width: undefined,
    fullWidth: false,
  },
} satisfies Meta<typeof AppButton>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppButton },
      setup() {
        return { args }
      },
      template: `
        <div style="width:320px; max-width:100%;">
          <AppButton
            :variant="args.variant"
            :size="args.size"
            :tone="args.tone"
            :native-type="args.nativeType"
            :circle="args.circle"
            :disabled="args.disabled"
            :loading="args.loading"
            :color="args.color"
            :width="args.width"
            :full-width="args.fullWidth"
          >
            Button
          </AppButton>
        </div>
      `,
    }),
  },
  `<AppButton variant="fill" size="md">Button</AppButton>`,
)

export const Variants: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButton },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; width:320px; max-width:100%;">
          <div style="display:flex; gap:12px; align-items:flex-start; flex-wrap:wrap;">
            <div style="display:flex; flex-direction:column; gap:8px; width:154px;">
              <span style="font-size:12px; color:var(--color-neutral-gray-600);">fill</span>
              <AppButton variant="fill" size="md">Button</AppButton>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; width:154px;">
              <span style="font-size:12px; color:var(--color-neutral-gray-600);">line</span>
              <AppButton variant="line" size="md">Button</AppButton>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; width:154px;">
              <span style="font-size:12px; color:var(--color-neutral-gray-600);">ghost</span>
              <AppButton variant="ghost" size="md">Button</AppButton>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; width:154px;">
              <span style="font-size:12px; color:var(--color-neutral-gray-600);">text</span>
              <AppButton variant="text" size="md">Button</AppButton>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">wide (full width)</span>
            <AppButton variant="wide" size="md">Button</AppButton>
          </div>
        </div>
      `,
    }),
  },
  `<AppButton variant="fill">Button</AppButton>
<AppButton variant="line">Button</AppButton>
<AppButton variant="ghost">Button</AppButton>
<AppButton variant="text">Button</AppButton>
<AppButton variant="wide">Button</AppButton>`,
)

export const Sizes: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButton },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; align-items:flex-start;">
          <AppButton variant="fill" size="xs">Button</AppButton>
          <AppButton variant="fill" size="sm">Button</AppButton>
          <AppButton variant="fill" size="md">Button</AppButton>
          <div style="width:470px; max-width:100%;">
            <AppButton variant="fill" size="xl">Button</AppButton>
          </div>
        </div>
      `,
    }),
  },
  `<AppButton size="xs">Button</AppButton>
<AppButton size="sm">Button</AppButton>
<AppButton size="md">Button</AppButton>
<AppButton size="xl">Button</AppButton>`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButton },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; align-items:flex-start;">
          <AppButton variant="fill" size="md">Button</AppButton>
          <AppButton variant="fill" size="md" disabled>Button</AppButton>
          <AppButton variant="fill" size="md" loading>Button</AppButton>
        </div>
      `,
    }),
  },
  `<AppButton>Button</AppButton>
<AppButton disabled>Button</AppButton>
<AppButton loading>Button</AppButton>`,
)

export const Tones: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButton },
      template: `
        <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
          <AppButton variant="fill" size="sm" tone="primary">조회</AppButton>
          <AppButton variant="fill" size="sm" tone="secondary">등록</AppButton>
          <AppButton variant="fill" size="sm" tone="danger">삭제</AppButton>
          <AppButton variant="line" size="sm" tone="danger">삭제</AppButton>
        </div>
      `,
    }),
  },
  `<AppButton tone="primary">조회</AppButton>
<AppButton tone="secondary">등록</AppButton>
<AppButton tone="danger">삭제</AppButton>
<AppButton variant="line" tone="danger">삭제</AppButton>`,
)

export const Circle: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButton, Icon },
      template: `
        <div style="display:flex; gap:12px; align-items:center;">
          <AppButton variant="ghost" size="xs" circle>
            <Icon name="search" :size="16" />
          </AppButton>
          <AppButton variant="ghost" size="sm" circle :width="40">
            <Icon name="search" :size="16" />
          </AppButton>
          <AppButton variant="ghost" size="md" circle>
            <Icon name="search" :size="20" />
          </AppButton>
        </div>
      `,
    }),
  },
  `<AppButton variant="ghost" size="xs" circle>
  <Icon name="search" :size="16" />
</AppButton>
<AppButton variant="ghost" size="sm" circle :width="40">
  <Icon name="search" :size="16" />
</AppButton>
<AppButton variant="ghost" size="md" circle>
  <Icon name="search" :size="20" />
</AppButton>`,
)

export const Text: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButton },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; align-items:flex-start;">
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">기본</span>
            <AppButton variant="text" size="md">Button</AppButton>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">disabled</span>
            <AppButton variant="text" size="md" disabled>Button</AppButton>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">커스텀 색상</span>
            <AppButton variant="text" size="md" color="var(--color-primary-500)">Button</AppButton>
          </div>
        </div>
      `,
    }),
  },
  `<AppButton variant="text">Button</AppButton>
<AppButton variant="text" disabled>Button</AppButton>
<AppButton variant="text" color="var(--color-primary-500)">Button</AppButton>`,
)

export const FullWidth: Story = withSource<Story>(
  {
    parameters: {
      docs: {
        description: {
          story:
            '`fullWidth` prop을 사용하면 부모 너비에 꽉 차게 표시된다. `width` prop보다 우선 적용된다.',
        },
      },
    },
    render: () => ({
      components: { AppButton },
      template: `
        <div style="display:flex; flex-direction:column; gap:12px; width:320px; max-width:100%;">
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">fill + fullWidth</span>
            <AppButton variant="fill" size="md" full-width>Button</AppButton>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">line + fullWidth</span>
            <AppButton variant="line" size="md" full-width>Button</AppButton>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">sm + fullWidth</span>
            <AppButton variant="fill" size="sm" full-width>Button</AppButton>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            <span style="font-size:12px; color:var(--color-neutral-gray-600);">width=100 이어도 fullWidth 우선</span>
            <AppButton variant="fill" size="md" :width="100" full-width>Button</AppButton>
          </div>
        </div>
      `,
    }),
  },
  `<AppButton variant="fill" full-width>Button</AppButton>
<AppButton variant="line" full-width>Button</AppButton>
<AppButton size="sm" full-width>Button</AppButton>
<!-- width prop이 있어도 full-width가 우선 -->
<AppButton :width="100" full-width>Button</AppButton>`,
)

export const CustomColor: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppButton },
      template: `
        <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
          <AppButton variant="fill" size="md" color="var(--color-system-red-500)">Delete</AppButton>
          <AppButton variant="line" size="md" color="var(--color-system-info-500)">Info</AppButton>
          <div style="width:320px;">
            <AppButton variant="wide" size="sm" color="var(--color-system-success-500)">
              Confirm
            </AppButton>
          </div>
        </div>
      `,
    }),
  },
  `<AppButton color="var(--color-system-red-500)">Delete</AppButton>
<AppButton variant="line" color="var(--color-system-info-500)">Info</AppButton>
<AppButton variant="wide" size="sm" color="var(--color-system-success-500)">Confirm</AppButton>`,
)
