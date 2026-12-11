<template>
  <!-- 제목/액션 헤더와 본문 슬롯만 제공하는 콘텐츠 레이아웃 컴포넌트 -->
  <component :is="as" class="content-section">
    <div v-if="$slots.header" class="content-section__header">
      <slot name="header" />
    </div>

    <div v-else-if="hasHeaderContent" class="content-section__header">
      <div class="content-section__header-left">
        <Typography v-if="title" variant="label-lg-b" color="var(--color-neutral-gray-900)">
          {{ title }}
        </Typography>
        <slot name="header-left" />
      </div>
      <div v-if="$slots['header-right']" class="content-section__header-right">
        <slot name="header-right" />
      </div>
    </div>

    <div class="content-section__body">
      <slot />
    </div>
  </component>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'

import { Typography } from '@/components/app'

const slots = useSlots()

const props = withDefaults(
  defineProps<{
    title?: string
    as?: keyof HTMLElementTagNameMap
  }>(),
  {
    title: undefined,
    as: 'section',
  },
)

const hasHeaderContent = computed(() =>
  Boolean(props.title || slots['header-left'] || slots['header-right']),
)
</script>

<style scoped lang="scss">
.content-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  min-height: 0;

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    gap: 24px;
    height: 32px;
  }

  &__header-left {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;

    > :deep(.typography) {
      flex-shrink: 0;
    }
  }

  &__header-right {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__body {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}
</style>
