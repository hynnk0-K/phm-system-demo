<template>
  <div class="image-panel">
    <SectionPanel title="이미지" background="muted" class="image-panel__section">
      <AppCarousel
        ref="carouselRef"
        :items="imageSlides"
        :item-key="(slide) => slide.id"
        height="178px"
        arrow="never"
        indicator-position="none"
        :loop="canMoveImage"
        class="image-panel__carousel"
        @change="handleImageChange"
      >
        <template #default="{ item: slide }">
          <img class="image-panel__image" :src="slide.src" :alt="slide.alt" />
          <span
            v-for="marker in slide.markers"
            :key="marker.label"
            class="image-panel__marker"
            :style="getMarkerStyle(marker)"
          >
            <Typography as="span" variant="body-lg-m" color="var(--color-neutral-white)">
              {{ marker.label }}
            </Typography>
          </span>
        </template>
      </AppCarousel>
    </SectionPanel>

    <div class="image-panel__controls" aria-label="스테이션 이미지 탐색">
      <button
        type="button"
        class="image-panel__control-button"
        aria-label="이전 이미지"
        :disabled="!canMoveImage"
        @click="showPreviousImage"
      >
        <Icon name="play_arrow" :size="24" :color="controlColor" />
      </button>
      <div class="image-panel__indicators" role="tablist" aria-label="이미지 목록">
        <button
          v-for="(image, index) in imageSlides"
          :key="image.id"
          type="button"
          class="image-panel__indicator"
          :class="{ 'image-panel__indicator--active': index === activeImageIndex }"
          :aria-label="`${index + 1}번 이미지 보기`"
          :aria-selected="index === activeImageIndex"
          role="tab"
          @click="goToImage(index)"
        />
      </div>
      <button
        type="button"
        class="image-panel__control-button"
        aria-label="다음 이미지"
        :disabled="!canMoveImage"
        @click="showNextImage"
      >
        <Icon name="play_arrow" :size="24" :color="controlColor" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { AppCarousel, Icon, Typography } from '@/components/app'
import { SectionPanel } from '@/components/common/layout'

type ImageMarker = {
  label: string
  left: number
  top: number
}

export type ImageSlide = {
  id: string
  src: string
  alt: string
  markers: ImageMarker[]
}

const props = defineProps<{
  imageSlides?: ImageSlide[]
}>()

const defaultImageSlides: ImageSlide[] = [
  {
    id: 'station-overview-1',
    src: '/images/shop-layout-placeholder.svg',
    alt: '스테이션 설비 배치 이미지 1',
    markers: [
      { label: '1', left: 13.2, top: 14 },
      { label: '2', left: 34.6, top: 14 },
      { label: '3', left: 51.4, top: 12.4 },
      { label: '4', left: 70, top: 12.4 },
      { label: '5', left: 3.2, top: 52.8 },
      { label: '6', left: 32, top: 54.5 },
      { label: '7', left: 56.9, top: 54.5 },
      { label: '8', left: 85.5, top: 52.8 },
    ],
  },
  {
    id: 'station-overview-2',
    src: '/images/shop-layout-placeholder.svg',
    alt: '스테이션 설비 배치 이미지 2',
    markers: [
      { label: '1', left: 17, top: 20 },
      { label: '2', left: 45, top: 20 },
      { label: '3', left: 72, top: 20 },
      { label: '4', left: 30, top: 58 },
      { label: '5', left: 60, top: 58 },
    ],
  },
  {
    id: 'station-overview-3',
    src: '/images/shop-layout-placeholder.svg',
    alt: '스테이션 설비 배치 이미지 3',
    markers: [
      { label: '1', left: 22, top: 34 },
      { label: '2', left: 48, top: 34 },
      { label: '3', left: 74, top: 34 },
    ],
  },
  {
    id: 'station-overview-4',
    src: '/images/shop-layout-placeholder.svg',
    alt: '스테이션 설비 배치 이미지 4',
    markers: [],
  },
  {
    id: 'station-overview-5',
    src: '/images/shop-layout-placeholder.svg',
    alt: '스테이션 설비 배치 이미지 5',
    markers: [],
  },
  {
    id: 'station-overview-6',
    src: '/images/shop-layout-placeholder.svg',
    alt: '스테이션 설비 배치 이미지 6',
    markers: [],
  },
]

const imageSlides = computed(() =>
  props.imageSlides && props.imageSlides.length > 0 ? props.imageSlides : defaultImageSlides,
)
const canMoveImage = computed(() => imageSlides.value.length > 1)
const controlColor = computed(() =>
  canMoveImage.value ? 'var(--color-primary-200)' : 'var(--color-neutral-gray-300)',
)
const activeImageIndex = ref(0)

type CarouselExposed = {
  next: () => void
  prev: () => void
  setActiveItem: (index: number | string) => void
}

const carouselRef = ref<CarouselExposed>()

function getMarkerStyle(marker: ImageMarker) {
  return {
    left: `${marker.left}%`,
    top: `${marker.top}%`,
  }
}

function handleImageChange(activeIndex: number): void {
  activeImageIndex.value = activeIndex
}

function showPreviousImage(): void {
  carouselRef.value?.prev()
}

function showNextImage(): void {
  carouselRef.value?.next()
}

function goToImage(index: number): void {
  carouselRef.value?.setActiveItem(index)
}
</script>

<style scoped lang="scss">
.image-panel {
  display: flex;
  flex: 0 0 246px;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;

  &__section {
    width: 100%;
    height: 214px;
    flex: 0 0 214px;
  }

  &__carousel {
    width: 100%;
    height: 178px;
    flex-shrink: 0;
  }

  &__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__marker {
    position: absolute;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background-color: rgb(246 177 27 / 70%);
    border: 2px solid rgb(255 249 228 / 70%);
    border-radius: 50%;
    transform: translate(-50%, -50%);
  }

  &__controls {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 24px;
  }

  &__control-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    color: var(--color-primary-200);
    background: transparent;
    border: 0;
    cursor: pointer;

    &:first-child {
      transform: rotate(180deg);
    }

    &:disabled {
      cursor: default;
    }
  }

  &__indicators {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__indicator {
    width: 6px;
    height: 6px;
    padding: 0;
    background-color: var(--color-primary-200);
    border: 0;
    border-radius: 50%;
    cursor: pointer;

    &--active {
      background-color: var(--color-primary-500);
    }
  }
}
</style>
