<template>
  <el-collapse-transition>
    <component :is="as" v-if="visible" v-bind="$attrs">
      <slot />
    </component>
  </el-collapse-transition>
</template>

<script setup lang="ts">
defineOptions({
  inheritAttrs: false,
})

withDefaults(
  defineProps<{
    visible: boolean
    as?: 'div' | 'section' | 'ul' | 'li'
  }>(),
  {
    as: 'div',
  },
)
</script>
