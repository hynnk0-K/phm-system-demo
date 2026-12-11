<template>
  <ContentSurface class="dashboard-board-frame">
    <div class="dashboard-board-frame__header">
      <div class="dashboard-board-frame__title">
        <Typography variant="body-md-b" color="var(--color-neutral-gray-900)" nowrap>
          {{ title }}
        </Typography>
        <template v-if="headerSubtitle">
          <span class="dashboard-board-frame__title-dot" aria-hidden="true" />
          <Typography variant="body-md-m" color="var(--color-primary-500)" nowrap>
            {{ headerSubtitle }}
          </Typography>
          <Typography
            v-if="headerSubtitleIndex !== undefined && headerSubtitleTotal !== undefined"
            variant="body-md-m"
            color="var(--color-neutral-gray-600)"
            nowrap
          >
            (<Typography as="span" variant="body-md-m" color="var(--color-primary-500)">
              {{ headerSubtitleIndex }}
            </Typography>
            /{{ headerSubtitleTotal }})
          </Typography>
        </template>
      </div>

      <div
        v-if="$slots['header-right'] || showToggle"
        class="dashboard-board-frame__header-right"
        :class="{
          'dashboard-board-frame__header-right--separated':
            $slots['header-right'] && headerRightSeparated,
        }"
        :style="headerRightStyle"
      >
        <slot name="header-right" />
        <button
          v-if="showToggle"
          type="button"
          class="dashboard-board-frame__toggle"
          :aria-expanded="expanded"
          @click="emit('update:expanded', !expanded)"
        >
          <Typography as="span" variant="label-md-sb" color="var(--color-neutral-gray-500)">
            {{ expanded ? '보드 숨기기' : '보드 펼치기' }}
          </Typography>
          <Icon
            :name="expanded ? 'expand_more' : 'expand_less'"
            :size="16"
            color="var(--color-neutral-gray-500)"
          />
        </button>
      </div>
    </div>

    <slot />
  </ContentSurface>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { Typography } from '@/components/app'
import { ContentSurface } from '@/components/common/layout'

const props = withDefaults(
  defineProps<{
    title?: string
    headerSubtitle?: string
    headerSubtitleIndex?: number
    headerSubtitleTotal?: number
    expanded?: boolean
    headerRightWidth?: string
    headerRightSeparated?: boolean
    showToggle?: boolean
  }>(),
  {
    title: '종합현황',
    headerSubtitle: '',
    headerSubtitleIndex: undefined,
    headerSubtitleTotal: undefined,
    expanded: false,
    headerRightWidth: undefined,
    headerRightSeparated: true,
    showToggle: true,
  },
)

const emit = defineEmits<{
  (event: 'update:expanded', value: boolean): void
}>()

const headerRightStyle = computed(() => {
  if (!props.headerRightWidth) {
    return undefined
  }

  return {
    width: props.headerRightWidth,
    flexBasis: props.headerRightWidth,
  }
})
</script>

<style scoped lang="scss">
.dashboard-board-frame {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  background-color: var(--color-neutral-gray-100);

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: 0 0 auto;
    gap: 24px;
    height: 45px;
    padding: 0 16px;
    border-bottom: 1px solid var(--color-neutral-gray-300);
    background-color: var(--color-neutral-white);
  }

  &__header-right {
    box-sizing: border-box;
    display: flex;
    align-items: stretch;
    justify-content: flex-end;
    gap: 12px;
    align-self: stretch;
    min-width: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__title-dot {
    flex: 0 0 auto;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-400);
    border-radius: 50%;
  }

  &__header-right--separated {
    margin-right: -16px;
    padding: 0 16px;
    border-left: 1px solid var(--color-neutral-gray-300);
  }

  &__toggle {
    display: inline-flex;
    align-items: center;
    align-self: center;
    gap: 2px;
    min-width: 0;
    height: 22px;
    padding: 2px 4px 2px 6px;
    color: var(--color-neutral-gray-500);
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-200);
    border-radius: 4px;
  }
}
</style>
