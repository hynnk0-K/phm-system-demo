import type { Meta, StoryObj } from '@storybook/vue3-vite'

import { AppButton } from '@/components/app'
import { ToastContainer, ToastItem } from '@/components/common/feedback'
import { toast, toastItems } from '@/utils/toast'

const meta = {
  title: 'Common/Toast',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          '전역 토스트 알림과 개별 ToastItem UI를 함께 확인하는 스토리다. 버튼 클릭으로 실제 토스트 동작을 확인하고, 아래에서 아이템 외형도 비교할 수 있다.',
      },
    },
  },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

export const ToastItemShapes: Story = {
  name: 'Toast',
  parameters: {
    docs: {
      description: {
        story: 'ToastItem 컴포넌트의 시각 형태를 variant별로 고정 렌더링한 예시',
      },
    },
  },
  render: () => ({
    components: { ToastItem },
    setup() {
      const sampleToasts = [
        {
          id: 1,
          variant: 'success',
          title: 'Success Message Title',
          text: '저장이 완료되었습니다.',
        },
        {
          id: 2,
          variant: 'error',
          title: 'Error Message Title',
          text: '요청을 처리할 수 없습니다.',
        },
        {
          id: 3,
          variant: 'warning',
          title: 'Warning Message Title',
          text: '확인이 필요합니다.',
        },
        {
          id: 4,
          variant: 'info',
          title: 'Info Message Title',
          text: '새로운 업데이트가 있습니다.',
        },
        {
          id: 5,
          variant: 'success',
          title: '저장되었습니다.',
        },
      ] as const

      return { sampleToasts }
    },
    template: `
      <div style="display:flex; flex-direction:column; gap:12px; align-items:flex-start; padding:8px 0;">
        <ToastItem
          v-for="item in sampleToasts"
          :key="item.id"
          :toast="item"
          @close="undefined"
        />
      </div>
    `,
  }),
}

export const TriggerByButton: Story = {
  name: 'Trigger By Button',
  parameters: {
    docs: {
      description: {
        story: '버튼 클릭으로 실제 전역 토스트를 띄우는 예시',
      },
    },
  },
  render: () => ({
    components: { AppButton, ToastContainer },
    setup() {
      toastItems.splice(0, toastItems.length)

      return {
        onSuccess: () =>
          toast.success('저장이 완료되었습니다.', { title: 'Success Message Title' }),
        onError: () => toast.error('요청을 처리할 수 없습니다.', { title: 'Error Message Title' }),
        onWarning: () => toast.warning('확인이 필요합니다.', { title: 'Warning Message Title' }),
        onInfo: () => toast.info('새로운 업데이트가 있습니다.', { title: 'Info Message Title' }),
        onTitleOnly: () => toast.success(undefined, { title: '저장되었습니다.' }),
      }
    },
    template: `
      <div style="display:flex; flex-direction:column; gap:16px; min-height:240px;">
        <div style="display:flex; gap:12px; flex-wrap:wrap;">
          <AppButton variant="fill" size="md" @click="onSuccess">Success Toast</AppButton>
          <AppButton variant="fill" size="md" @click="onError">Error Toast</AppButton>
          <AppButton variant="fill" size="md" @click="onWarning">Warning Toast</AppButton>
          <AppButton variant="fill" size="md" @click="onInfo">Info Toast</AppButton>
          <AppButton variant="fill" size="md" @click="onTitleOnly">Title Only</AppButton>
        </div>
        <ToastContainer />
      </div>
    `,
  }),
}
