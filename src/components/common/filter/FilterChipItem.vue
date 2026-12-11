<template>
  <span ref="rootRef" class="filter-chips__item">
    <Icon name="filter_alt" :size="16" color="var(--color-neutral-gray-700)" />
    <Typography
      as="span"
      class="filter-chips__label"
      variant="body-md-m"
      color="var(--color-neutral-gray-700)"
      ellipsis
    >
      {{ chip.label }}
    </Typography>
    <button
      type="button"
      class="filter-chips__close"
      :tabindex="interactive ? undefined : -1"
      :aria-label="`${chip.label} 필터 제거`"
      @click="onRemove"
    >
      <Icon name="close" :size="12" color="var(--color-neutral-gray-400)" />
    </button>
  </span>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { Icon, Typography } from '@/components/app'
import type { SearchFilterChip } from '@/composables/useSearchFilter'

const props = withDefaults(
  defineProps<{
    chip: SearchFilterChip
    interactive?: boolean
  }>(),
  { interactive: true },
)

const emit = defineEmits<{
  remove: [key: string]
}>()

const rootRef = ref<HTMLElement | null>(null)

function onRemove(): void {
  if (!props.interactive) {
    return
  }
  emit('remove', props.chip.key)
}

defineExpose({
  getRootElement: () => rootRef.value,
})
</script>

<style scoped lang="scss">
.filter-chips__item {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  height: 28px;
  padding: 0 8px;
  background-color: var(--color-neutral-white);
  border: 1px solid var(--color-secondary-navy-400);
  border-radius: 8px;
}

.filter-chips__label {
  min-width: 0;
}

.filter-chips__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
}
</style>
