<template>
  <span v-if="false" />
</template>

<script lang="ts">
import type { InjectionKey, Slot } from 'vue'

export interface PageHeaderContentContext {
  clearPageHeaderContent: (slot: Slot) => void
  setPageHeaderContent: (slot: Slot) => void
}

export const pageHeaderContentKey: InjectionKey<PageHeaderContentContext> =
  Symbol('page-header-content')
</script>

<script setup lang="ts">
import {
  inject,
  onActivated,
  onBeforeUnmount,
  onDeactivated,
  onMounted,
  onUpdated,
  useSlots,
} from 'vue'

const slots = useSlots()
const pageHeaderContent = inject(pageHeaderContentKey)
let active = true

function syncPageHeaderContent(): void {
  if (active && slots.default) {
    pageHeaderContent?.setPageHeaderContent(slots.default)
  }
}

onMounted(syncPageHeaderContent)
onUpdated(syncPageHeaderContent)
onActivated(() => {
  active = true
  syncPageHeaderContent()
})
onDeactivated(() => {
  active = false
  if (slots.default) pageHeaderContent?.clearPageHeaderContent(slots.default)
})

onBeforeUnmount(() => {
  if (slots.default) {
    pageHeaderContent?.clearPageHeaderContent(slots.default)
  }
})
</script>
