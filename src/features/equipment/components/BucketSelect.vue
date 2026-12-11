<template>
  <div class="bucket-select">
    <Typography
      variant="label-sm-b"
      color="var(--color-neutral-gray-600)"
      line-height="12px"
      nowrap
    >
      평균
    </Typography>
    <AppButtonGroup
      :model-value="modelValue"
      :items="items"
      size="sm"
      full-width
      @update:model-value="(value) => emit('update:modelValue', value)"
    />
  </div>
</template>

<script setup lang="ts">
import { AppButtonGroup, Typography } from '@/components/app'
import type { DataBucket, DataBucketItem } from '@/constants/dataBucket'

// 집계 단위 선택. 데이터 분석·다중조회의 카드 헤더와 캔들 모달이 같은 규격을 쓴다.
defineProps<{
  modelValue: DataBucket
  items: DataBucketItem[]
}>()

const emit = defineEmits<{
  'update:modelValue': [bucket: DataBucket]
}>()
</script>

<style scoped lang="scss">
.bucket-select {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  gap: 16px;
  width: 370px;
  height: 32px;
  padding-left: 16px;
}
</style>
