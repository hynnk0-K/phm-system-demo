<template>
  <!-- 흰 배경, 테두리, 라운드 같은 외곽 surface 디자인만 담당하는 컨테이너 -->
  <component :is="as" class="content-surface" :style="surfaceStyle">
    <slot />
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    as?: keyof HTMLElementTagNameMap
    padding?: boolean | number | string
  }>(),
  {
    as: 'div',
    padding: false,
  },
)

const surfaceStyle = computed(() => {
  if (props.padding === false) {
    return undefined
  }

  return {
    padding:
      props.padding === true
        ? '16px'
        : typeof props.padding === 'number'
          ? `${props.padding}px`
          : props.padding,
  }
})
</script>

<style scoped lang="scss">
.content-surface {
  min-width: 0;
  min-height: 0;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--color-neutral-gray-300);
  border-radius: 8px;
  overflow: hidden;
}
</style>
