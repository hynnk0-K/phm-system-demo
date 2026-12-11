<template>
  <el-popover v-bind="$attrs" :popper-class="resolvedPopperClass">
    <slot />

    <template #reference>
      <slot name="reference" />
    </template>
  </el-popover>
</template>

<script setup lang="ts">
import { computed } from 'vue'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    /** `app-popover`에 추가할 popper 클래스 */
    popperClass?: string
  }>(),
  { popperClass: '' },
)

const resolvedPopperClass = computed(() =>
  ['app-popover', props.popperClass].filter(Boolean).join(' '),
)
</script>

<style scoped lang="scss">
:global(.app-popover .el-popper__arrow) {
  display: none;
}

:global(.app-popover.el-popper),
:global(.app-popover.el-popper.is-light) {
  width: fit-content !important;
  max-width: min(336px, calc(100vw - 32px));
  background: var(--color-neutral-white);
  border: 0;
  border-radius: 8px;
  box-sizing: border-box;
  box-shadow: 0 0 6px 0 rgb(0 0 0 / 15%);
}

:global(.app-popover.el-popover) {
  padding: 8px;
}
</style>
