<template>
  <AppModal
    :model-value="modelValue"
    title="차트 설정 도움말"
    width="760px"
    :show-cancel="false"
    :show-confirm="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="chart-help">
      <!-- 좌: 공통 필터 + 분석유형 4가지 -->
      <div class="chart-help__col">
        <Typography variant="label-lg-m" line-height="1.5" color="var(--color-neutral-gray-900)">
          공통적으로 샵, 메인라인, 설비를 선택하고, 스테이션을 n개 선택 후 분석유형을 선택합니다.
          여기서 분석유형은 4가지로 나뉩니다.
        </Typography>

        <ol class="chart-help__types">
          <li v-for="type in analysisTypes" :key="type.title" class="chart-help__type">
            <Typography
              variant="label-lg-m"
              line-height="1.5"
              color="var(--color-neutral-gray-900)"
            >
              {{ type.title }}
            </Typography>
            <Typography variant="label-lg-m" line-height="1.5" color="var(--color-neutral-black)">
              -{{ type.desc }}
            </Typography>
          </li>
        </ol>
      </div>

      <!-- 우: 차트 전환 컨트롤 설명 -->
      <div class="chart-help__col">
        <div v-for="action in chartActions" :key="action.title" class="chart-help__action">
          <div class="chart-help__action-head">
            <Typography variant="label-lg-m" line-height="1.5" color="var(--color-neutral-black)">
              {{ action.title }}
            </Typography>
            <component :is="action.control" />
          </div>
          <Typography
            v-for="line in action.lines"
            :key="line"
            variant="label-lg-m"
            line-height="1.5"
            color="var(--color-neutral-black)"
          >
            -{{ line }}
          </Typography>
        </div>
      </div>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { h } from 'vue'

import { AppButton, AppModal, Icon, Typography } from '@/components/app'

defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const analysisTypes = [
  { title: '1. 유사설비 비교', desc: '설비 n대의 동일 진단타입을 비교합니다.' },
  { title: '2. 진단타입 비교', desc: '설비 1대의 여러 진단타입을 비교합니다.' },
  { title: '3. 기간 비교', desc: '설비 1대의 동일 진단타입을 기간별로 비교합니다.' },
  {
    title: '4. 설비통계 비교',
    desc: '설비 n대의 여러 진단타입을 기간별로 합산하여 바차트 형태로 비교합니다.',
  },
]

// 실제 차트 컨트롤과 같은 모양을 예시로 보여준다. (클릭 동작 없음)
const iconButton = (name: string) =>
  h(
    AppButton,
    { size: 'xs', variant: 'line', tone: 'primary', icon: true, width: 32, tabindex: -1 },
    () => h(Icon, { name, size: 20, color: 'var(--color-primary-500)' }),
  )

const chartActions = [
  {
    title: '데이터비교',
    control: () =>
      h(
        AppButton,
        { size: 'xs', variant: 'line', tone: 'primary', tabindex: -1 },
        () => '데이터비교',
      ),
    lines: [
      '차트를 겹쳐보는 기능으로 기존 차트를 기준으로 진단타입 별 데이터를 선택해 데이터를 비교합니다.',
    ],
  },
  {
    title: '캔들차트',
    control: () => iconButton('candlestick_chart'),
    lines: [
      '기존 차트를 캔들차트로 스위칭합니다.',
      '데이터비교 차트에서는 한 항목만 캔들차트로 변경가능합니다.',
    ],
  },
  {
    title: '바차트(기간합산데이터)',
    control: () => iconButton('bar_chart'),
    lines: ['기존 차트를 비교바 차트로 스위칭합니다. 기간별 합산 데이터를 표출합니다.'],
  },
]
</script>

<style scoped lang="scss">
.chart-help {
  padding: 8px 8px 24px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px 32px;
  // 한글이 단어 중간에서 끊기지 않게 (기본값이면 글자 단위로 줄바꿈되어 찌그러져 보임)
  :deep(.typography) {
    word-break: keep-all;
  }

  &__col {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  &__types {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding-left: 10px;
    list-style: decimal;
  }

  &__type {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  &__action {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-left: 12px;
    // 좌측 불릿
    position: relative;

    &::before {
      position: absolute;
      top: 8px;
      left: 0;
      width: 3px;
      height: 3px;
      background-color: var(--color-neutral-gray-900);
      border-radius: 50%;
      content: '';
    }
  }

  &__action-head {
    display: flex;
    align-items: top;
    justify-content: space-between;
    gap: 8px;
  }
}
</style>
