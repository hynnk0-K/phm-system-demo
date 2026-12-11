<template>
  <el-carousel
    ref="carouselRef"
    :height="height"
    :initial-index="initialIndex"
    :arrow="arrow"
    :indicator-position="indicatorPosition"
    :autoplay="autoplay"
    :loop="loop"
    :interval="interval"
    :trigger="trigger"
    class="app-carousel"
    @change="handleChange"
  >
    <el-carousel-item
      v-for="(item, index) in items"
      :key="getItemKey(item, index)"
      class="app-carousel__item"
    >
      <slot :item="item" :index="index" />
    </el-carousel-item>
  </el-carousel>
</template>

<script setup lang="ts" generic="T">
import type { CarouselInstance } from 'element-plus'
import { ref } from 'vue'

type AppCarouselArrow = 'always' | 'hover' | 'never'
type AppCarouselIndicatorPosition = '' | 'none' | 'outside'
type AppCarouselTrigger = 'click' | 'hover'

interface AppCarouselProps<T> {
  items: readonly T[]
  itemKey?: (item: T, index: number) => string | number
  height?: string
  initialIndex?: number
  arrow?: AppCarouselArrow
  indicatorPosition?: AppCarouselIndicatorPosition
  autoplay?: boolean
  loop?: boolean
  interval?: number
  trigger?: AppCarouselTrigger
}

const props = withDefaults(defineProps<AppCarouselProps<T>>(), {
  itemKey: undefined,
  height: '100%',
  initialIndex: 0,
  arrow: 'hover',
  indicatorPosition: '',
  autoplay: false,
  loop: true,
  interval: 3000,
  trigger: 'click',
})

const emit = defineEmits<{
  change: [activeIndex: number, oldIndex: number]
}>()

const carouselRef = ref<CarouselInstance>()

function getItemKey(item: T, index: number): string | number {
  return props.itemKey ? props.itemKey(item, index) : index
}

function handleChange(activeIndex: number, oldIndex: number): void {
  emit('change', activeIndex, oldIndex)
}

function next(): void {
  carouselRef.value?.next()
}

function prev(): void {
  carouselRef.value?.prev()
}

function setActiveItem(index: number | string): void {
  carouselRef.value?.setActiveItem(index)
}

defineExpose({ next, prev, setActiveItem })
</script>

<style scoped lang="scss">
.app-carousel {
  width: 100%;
}
</style>
