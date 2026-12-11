<template>
  <div class="series-label-cell">
    <span v-if="color" class="series-label-cell__dot" :style="{ backgroundColor: color }" />
    <Typography variant="label-md-r" color="var(--color-neutral-black)" nowrap>
      {{ label }}
    </Typography>
  </div>
</template>

<script setup lang="ts">
import { Typography } from '@/components/app'

// 통계표 첫 컬럼. color 가 있으면 차트 라인과 같은 색 dot 을 앞에 붙인다.
defineProps<{
  label: string
  color?: string
}>()
</script>

<style scoped lang="scss">
.series-label-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  &__dot {
    flex-shrink: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
}
</style>
