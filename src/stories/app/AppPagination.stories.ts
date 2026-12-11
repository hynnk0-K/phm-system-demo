import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'

import { AppPagination } from '@/components/app'

import { withSource } from '../_utils'

const meta = {
  title: 'App/AppPagination',
  component: AppPagination,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: '순수 pager 역할만 담당하는 앱 표준 페이지네이션 컴포넌트.',
      },
    },
  },
  argTypes: {
    page: {
      control: 'number',
      description: '현재 페이지 번호',
      table: { defaultValue: { summary: '1' } },
    },
    pageSize: {
      control: 'number',
      description: '페이지당 데이터 개수',
      table: { defaultValue: { summary: '20' } },
    },
    total: {
      control: 'number',
      description: '전체 데이터 건수',
      table: { defaultValue: { summary: '380' } },
    },
    disabled: {
      control: 'boolean',
      description: '페이지 이동 상호작용 비활성화 여부',
      table: { defaultValue: { summary: 'false' } },
    },
  },
} satisfies Meta<typeof AppPagination>

export default meta

type Story = StoryObj<typeof meta>

export const States: Story = withSource<Story>(
  {
    args: {
      page: 1,
      pageSize: 20,
      total: 380,
      disabled: false,
    },
    render: (args) => ({
      components: { AppPagination },
      setup() {
        const page = ref(args.page)
        return { args, page }
      },
      template: `
        <div style="display:flex; flex-direction:column; gap:16px; padding:40px; background:#f5f5f5;">
          <div style="display:flex; justify-content:center; background:#ffffff; border:1px solid #dfdfdf; border-radius:8px; padding:8px 16px;">
            <AppPagination
              :page="page"
              :page-size="args.pageSize"
              :total="args.total"
              @update:page="page = $event"
            />
          </div>

          <div style="display:flex; justify-content:center; background:#ffffff; border:1px solid #dfdfdf; border-radius:8px; padding:8px 16px;">
            <AppPagination :page="10" :page-size="20" :total="400" />
          </div>

          <div style="display:flex; justify-content:center; background:#ffffff; border:1px solid #dfdfdf; border-radius:8px; padding:8px 16px;">
            <AppPagination :page="1" :page-size="10" :total="6" disabled />
          </div>
        </div>
      `,
    }),
  },
  `<script setup lang="ts">
import { ref } from 'vue'
import { AppPagination } from '@/components/app'

const page = ref(1)
</script>

<template>
  <!-- 기본 -->
  <AppPagination
    :page="page"
    :page-size="20"
    :total="380"
    @update:page="page = $event"
  />

  <!-- 중간 페이지 -->
  <AppPagination :page="10" :page-size="20" :total="400" />

  <!-- 비활성화 -->
  <AppPagination :page="1" :page-size="10" :total="6" disabled />
</template>`,
)
