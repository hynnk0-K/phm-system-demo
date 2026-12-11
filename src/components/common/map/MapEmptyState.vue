<template>
  <div class="map-empty-state">
    <Icon :name="icon" :size="40" color="var(--color-neutral-gray-500)" />
    <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
      {{ text }}
    </Typography>
  </div>
</template>

<script setup lang="ts">
import { Icon, Typography } from '@/components/app'

// 도면 미선택/미등록/로드 실패 등 이미지가 없는 상태의 공통 표시
withDefaults(defineProps<{ text: string; icon?: string }>(), {
  icon: 'image',
})
</script>

<style scoped lang="scss">
.map-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
</style>
