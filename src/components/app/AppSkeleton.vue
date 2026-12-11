<script setup lang="ts">
interface AppSkeletonProps {
  // 'text': 줄(line) 형태 스켈레톤, 'image': 영역을 채우는 박스 스켈레톤
  variant?: 'text' | 'image'
  rows?: number
  animated?: boolean
  throttle?: number
}

withDefaults(defineProps<AppSkeletonProps>(), {
  variant: 'text',
  rows: 3,
  animated: true,
  throttle: 0,
})
</script>

<template>
  <el-skeleton
    v-if="variant === 'image'"
    :animated="animated"
    :throttle="throttle"
    class="app-skeleton app-skeleton--image"
  >
    <template #template>
      <el-skeleton-item variant="rect" />
    </template>
  </el-skeleton>

  <el-skeleton v-else :animated="animated" :rows="rows" :throttle="throttle" class="app-skeleton" />
</template>

<style scoped lang="scss">
.app-skeleton {
  :deep(.el-skeleton__p) {
    margin-top: 8px;
  }

  :deep(.el-skeleton__item) {
    height: 12px;
    border-radius: 999px;
  }

  &--image {
    display: block;
    width: 100%;
    height: 100%;

    :deep(.el-skeleton__item) {
      width: 100%;
      height: 100%;
      border-radius: 4px;
    }
  }
}
</style>
