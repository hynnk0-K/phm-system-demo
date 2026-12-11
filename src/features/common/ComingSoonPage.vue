<template>
  <div class="coming-soon-page">
    <Icon name="construction" :size="48" color="var(--color-neutral-gray-400)" />
    <Typography variant="title-md" color="var(--color-neutral-gray-700)">
      {{ title ? `${title} (개발 중)` : '개발 중입니다' }}
    </Typography>
    <Typography variant="body-md-r" color="var(--color-neutral-gray-500)">
      해당 화면은 준비 중입니다.
    </Typography>
  </div>
</template>

<script setup lang="ts">
import { Icon, Typography } from '@/components/app'

withDefaults(
  defineProps<{
    title?: string
  }>(),
  {
    title: '',
  },
)
</script>

<style scoped lang="scss">
.coming-soon-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  min-height: 0;
  text-align: center;
}
</style>
