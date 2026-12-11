import 'element-plus/dist/index.css'
import '@/styles/main.scss'
import './preview.css'

import { type Preview, setup } from '@storybook/vue3-vite'
import ElementPlus from 'element-plus'

import ToastContainer from '@/components/common/feedback/ToastContainer.vue'

setup((app) => {
  app.use(ElementPlus)
})

const preview: Preview = {
  decorators: [
    () => ({
      components: { ToastContainer },
      template: '<div><story /><ToastContainer /></div>',
    }),
  ],
  parameters: {
    layout: 'centered',
    options: {
      // 사이드바 순서. 알파벳 대신 역할(foundation > 액션 > 입력 > 내비 > 표시) 기준으로 묶는다.
      // 목록에 없는 story는 뒤에 알파벳 순으로 붙는다.
      storySort: {
        order: [
          'App',
          [
            'Typography',
            'AppButton',
            'AppButtonGroup',
            'AppDropdown',
            'AppInput',
            'AppTextarea',
            'AppSelect',
            'AppTreeSelect',
            'AppDatePicker',
            'AppCheckbox',
            'AppRadioGroup',
            'AppSwitch',
            'AppTabs',
            'AppSegmentedTabs',
            'AppPagination',
            'AppBadge',
            'AppChip',
            'AppTree',
            'AppCarousel',
          ],
          'Common',
        ],
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
}

export default preview
