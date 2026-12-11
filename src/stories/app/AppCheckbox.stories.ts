import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref, watch } from 'vue'

import { AppCheckbox } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppCheckbox',
  component: AppCheckbox,
  tags: ['autodocs'],
  parameters: {
    actions: { handles: ['change'] },
    docs: {
      description: {
        component: 'Figma 체크박스 기준으로 정리한 앱 표준 체크박스',
      },
    },
  },
  argTypes: {
    modelValue: { control: 'boolean', description: '체크 여부' },
    indeterminate: { control: 'boolean', description: '일부 선택 상태' },
    disabled: { control: 'boolean' },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md'],
      table: {
        type: { summary: "'sm' | 'md'" },
        defaultValue: { summary: 'sm' },
      },
    },
    label: { control: 'text' },
    ariaLabel: { control: 'text', description: '라벨이 없을 때 접근성 이름으로 사용한다.' },
  },
  args: {
    modelValue: false,
    indeterminate: false,
    disabled: false,
    size: 'sm',
    label: 'Label',
    ariaLabel: undefined,
  },
} satisfies Meta<typeof AppCheckbox>

export default meta

type Story = StoryObj<typeof meta>

export const Playground: Story = withSource<Story>(
  {
    render: (args) => ({
      components: { AppCheckbox },
      setup() {
        const checked = ref(args.modelValue)
        watch(
          () => args.modelValue,
          (value) => {
            checked.value = value
          },
        )
        return { args, checked }
      },
      template: `
        <AppCheckbox
          v-model="checked"
          :indeterminate="args.indeterminate"
          :disabled="args.disabled"
          :size="args.size"
          :label="args.label"
          :aria-label="args.ariaLabel"
        />
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppCheckbox } from '@/components/app'

const checked = ref(false)
</script>

<template>
  <AppCheckbox v-model="checked" label="Label" />
</template>`,
)

export const Sizes: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppCheckbox },
      setup() {
        const smChecked = ref(false)
        const mdChecked = ref(false)
        return { smChecked, mdChecked }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; align-items:flex-start;">
          <AppCheckbox v-model="smChecked" size="sm" label="Small" />
          <AppCheckbox v-model="mdChecked" size="md" label="Medium" />
        </div>
      `,
    }),
  },
  `<AppCheckbox v-model="smChecked" size="sm" label="Small" />
<AppCheckbox v-model="mdChecked" size="md" label="Medium" />`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppCheckbox },
      setup() {
        const unchecked = ref(false)
        const checked = ref(true)
        const indeterminate = ref(false)
        const disabledUnchecked = ref(false)
        const disabledChecked = ref(true)
        return { unchecked, checked, indeterminate, disabledUnchecked, disabledChecked }
      },
      template: `
        <div style="display:grid; grid-template-columns:repeat(2, max-content); gap:16px 40px; align-items:center;">
          <AppCheckbox v-model="unchecked" size="sm" label="Default" />
          <AppCheckbox v-model="checked" size="sm" label="Selected" />
          <AppCheckbox v-model="indeterminate" size="sm" label="Indeterminate" indeterminate />
          <AppCheckbox v-model="disabledUnchecked" size="sm" label="Disabled" disabled />
          <AppCheckbox v-model="disabledChecked" size="sm" label="Disabled selected" disabled />
        </div>
      `,
    }),
  },
  `<AppCheckbox v-model="unchecked" label="Default" />
<AppCheckbox v-model="checked" label="Selected" />
<AppCheckbox v-model="indeterminate" label="Indeterminate" indeterminate />
<AppCheckbox v-model="disabledUnchecked" label="Disabled" disabled />
<AppCheckbox v-model="disabledChecked" label="Disabled selected" disabled />`,
)

export const WithLabel: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppCheckbox },
      setup() {
        const small = ref(true)
        const medium = ref(true)
        const disabledSmall = ref(true)
        const disabledMedium = ref(false)
        return { small, medium, disabledSmall, disabledMedium }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; align-items:flex-start;">
          <AppCheckbox v-model="small" size="sm">Label</AppCheckbox>
          <AppCheckbox v-model="medium" size="md">Label</AppCheckbox>
          <AppCheckbox v-model="disabledSmall" size="sm" disabled>Label</AppCheckbox>
          <AppCheckbox v-model="disabledMedium" size="md" disabled>Label</AppCheckbox>
        </div>
      `,
    }),
  },
  `<!-- label prop 대신 default slot으로 라벨 전달 -->
<AppCheckbox v-model="checked" size="sm">Label</AppCheckbox>
<AppCheckbox v-model="checked" size="md">Label</AppCheckbox>
<AppCheckbox v-model="checked" size="sm" disabled>Label</AppCheckbox>
<AppCheckbox v-model="checked" size="md" disabled>Label</AppCheckbox>`,
)
