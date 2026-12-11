<template>
  <div class="main-header-panel-layout" :class="layoutClassName">
    <div class="main-header-panel-layout__header">
      <AppButton
        variant="ghost"
        size="xs"
        circle
        :width="24"
        :aria-label="`${title} 뒤로가기`"
        class="main-header-panel-layout__back"
        @click="emit('back')"
      >
        <Icon name="arrow_back_ios_new" :size="18" color="var(--color-neutral-gray-500)" />
      </AppButton>
      <Typography variant="label-lg-sb" color="var(--color-neutral-gray-900)">
        {{ title }}
      </Typography>
    </div>

    <div class="main-header-panel-layout__body">
      <slot />
    </div>

    <div v-if="$slots.footer" class="main-header-panel-layout__footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { AppButton, Icon, Typography } from '@/components/app'

const props = withDefaults(
  defineProps<{
    title: string
    scrollable?: boolean
    footerSeparated?: boolean
  }>(),
  {
    scrollable: false,
    footerSeparated: true,
  },
)

const emit = defineEmits<{
  back: []
}>()

const layoutClassName = computed(() => ({
  'main-header-panel-layout--scrollable': props.scrollable,
  'main-header-panel-layout--footer-separated': props.footerSeparated,
}))
</script>

<style scoped lang="scss">
.main-header-panel-layout {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 16px;
  background-color: var(--color-neutral-white);

  &--scrollable {
    height: min(936px, calc(100vh - 40px));
  }

  &__header {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 50px;
    padding: 16px;
    flex-shrink: 0;
  }

  &__back {
    padding: 0;
  }

  &__body {
    flex: 1 1 auto;
    min-height: 0;
  }

  &--scrollable &__body {
    overflow: auto;
  }

  &__footer {
    flex-shrink: 0;
    padding: 8px;
    background-color: var(--color-neutral-white);
  }

  &--footer-separated &__footer {
    border-top: 1px solid var(--color-neutral-gray-300);
  }
}
</style>
