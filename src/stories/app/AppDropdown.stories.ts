import type { Meta, StoryObj } from '@storybook/vue3-vite'

import { AppDivider, AppDropdown, Typography } from '@/components/app'

import { withSource } from '../_utils'

const defaultItems = [
  { command: 'language', label: '한/영 언어변경', highlighted: true },
  { command: 'admin', label: '관리자 설정' },
  { command: 'logout', label: '로그아웃' },
]

const mixedStateItems = [
  { command: 'active', label: '기본 항목' },
  { command: 'highlighted', label: '강조 항목', highlighted: true },
  { command: 'disabled', label: '비활성 항목', disabled: true },
  { command: 'logout', label: '로그아웃' },
]

const meta = {
  title: 'App/AppDropdown',
  component: AppDropdown,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Element Plus Dropdown을 감싼 앱 표준 드롭다운 컴포넌트. 기본 사용은 items + command 인터페이스를 쓰고, 특수한 패널은 dropdown 슬롯으로 직접 구성한다.',
      },
    },
  },
  argTypes: {
    trigger: {
      control: 'inline-radio',
      options: ['click', 'hover', 'contextmenu'],
      description: '드롭다운을 여는 트리거 방식',
      table: { defaultValue: { summary: 'click' } },
    },
    placement: {
      control: 'select',
      options: [
        'top',
        'top-start',
        'top-end',
        'bottom',
        'bottom-start',
        'bottom-end',
        'left',
        'left-start',
        'left-end',
        'right',
        'right-start',
        'right-end',
      ],
      description: '드롭다운 표시 위치',
      table: { defaultValue: { summary: 'bottom-end' } },
    },
    hideOnClick: {
      control: 'boolean',
      description: '아이템 클릭 시 패널 자동 닫힘 여부',
      table: { defaultValue: { summary: 'true' } },
    },
    teleported: {
      control: 'boolean',
      description: '팝퍼를 body로 teleport 할지 여부',
      table: { defaultValue: { summary: 'true' } },
    },
    width: { control: 'number', description: '드롭다운 패널 너비' },
    items: { control: 'object', description: '드롭다운 항목 목록' },
  },
} satisfies Meta<typeof AppDropdown>

export default meta

type Story = StoryObj<typeof meta>

export const Variants: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppDropdown, AppDivider, Typography },
      setup() {
        return { defaultItems }
      },
      template: `
        <div style="display:flex; gap:16px; align-items:flex-start; flex-wrap:wrap; padding:40px;">
          <AppDropdown :items="defaultItems" :width="242">
            <button type="button">기본 드롭다운</button>
          </AppDropdown>

          <AppDropdown :items="defaultItems" placement="bottom-start" :width="242">
            <button type="button">좌측 정렬</button>
          </AppDropdown>

          <AppDropdown placement="bottom-start" :hide-on-click="false" :width="240">
            <button type="button">커스텀 패널</button>
            <template #dropdown>
              <div style="display:flex; flex-direction:column; gap:8px; padding:16px 8px;">
                <div style="display:flex; min-height:55px; align-items:center; padding:0 8px;">
                  <div style="display:flex; flex-direction:column; gap:4px; width:162px;">
                    <Typography
                      as="p"
                      variant="body-sm-sb"
                      color="var(--color-neutral-gray-500)"
                      line-height="11px"
                    >
                      안성 알파라인
                    </Typography>
                    <div style="display:flex; flex-direction:column; gap:4px;">
                      <Typography
                        as="p"
                        variant="title-sm"
                        color="var(--color-neutral-black)"
                        :line-height="20"
                      >
                        홍길동
                      </Typography>
                      <Typography
                        as="p"
                        variant="label-md-m"
                        color="var(--color-neutral-gray-700)"
                        :line-height="16"
                      >
                        전극1234578910팀
                      </Typography>
                    </div>
                  </div>
                </div>
                <AppDivider color="var(--color-neutral-gray-300)" />
                <div style="display:flex; flex-direction:column; gap:4px;">
                  <button type="button" style="height:32px; padding:0 8px; text-align:left; background:transparent; border:0; border-radius:8px;">마이페이지</button>
                  <button type="button" style="height:32px; padding:0 8px; text-align:left; background:transparent; border:0; border-radius:8px;">메뉴얼</button>
                  <button type="button" style="height:32px; padding:0 8px; text-align:left; background:var(--color-primary-100); border:0; border-radius:8px;">언어 변경</button>
                  <button type="button" style="height:32px; padding:0 8px; text-align:left; background:transparent; border:0; border-radius:8px;">로그아웃</button>
                </div>
              </div>
            </template>
          </AppDropdown>
        </div>
      `,
    }),
  },
  `<!-- items 기반 기본 사용 -->
<AppDropdown :items="items" :width="242">
  <button type="button">기본 드롭다운</button>
</AppDropdown>

<!-- 위치 변경 -->
<AppDropdown :items="items" placement="bottom-start" :width="242">
  <button type="button">좌측 정렬</button>
</AppDropdown>

<!-- 커스텀 패널: dropdown 슬롯으로 직접 구성 -->
<AppDropdown placement="bottom-start" :hide-on-click="false" :width="240">
  <button type="button">커스텀 패널</button>
  <template #dropdown>
    <!-- 자유 구성 (프로필, 메뉴 등) -->
  </template>
</AppDropdown>`,
)

export const States: Story = withSource<Story>(
  {
    render: () => ({
      components: { AppDropdown },
      setup() {
        return { mixedStateItems }
      },
      template: `
        <div style="display:flex; gap:16px; align-items:flex-start; flex-wrap:wrap; padding:40px;">
          <AppDropdown :items="mixedStateItems" :width="242">
            <button type="button">상태 비교</button>
          </AppDropdown>

          <AppDropdown :items="mixedStateItems" :hide-on-click="false" :width="242">
            <button type="button">선택 후 유지</button>
          </AppDropdown>
        </div>
      `,
    }),
  },
  `<!-- 아이템 상태: 기본 / highlighted / disabled -->
const items = [
  { command: 'active', label: '기본 항목' },
  { command: 'highlighted', label: '강조 항목', highlighted: true },
  { command: 'disabled', label: '비활성 항목', disabled: true },
]

<AppDropdown :items="items" :width="242">
  <button type="button">상태 비교</button>
</AppDropdown>

<!-- 선택 후에도 닫히지 않게 -->
<AppDropdown :items="items" :hide-on-click="false" :width="242">
  <button type="button">선택 후 유지</button>
</AppDropdown>`,
)
