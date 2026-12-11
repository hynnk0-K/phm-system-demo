<template>
  <div class="app-image-carousel" :style="{ height }">
    <AppButton
      v-if="showNav && items.length > 1"
      class="app-image-carousel__nav"
      variant="ghost"
      icon
      :width="32"
      :disabled="!canPrev"
      aria-label="이전 이미지"
      @click="prev"
    >
      <Icon name="chevron_left" :size="32" color="var(--color-neutral-gray-500)" />
    </AppButton>

    <div class="app-image-carousel__frame">
      <Transition :name="slideDirection">
        <img
          v-if="activeUrl"
          :key="activeKey"
          class="app-image-carousel__image"
          :src="activeUrl"
          :alt="activeAlt"
        />
      </Transition>
      <div v-if="showCount && items.length" class="app-image-carousel__count">
        <Typography variant="body-md-m" color="var(--color-neutral-white)">
          {{ activeIndex + 1 }}/{{ items.length }}
        </Typography>
      </div>
    </div>

    <AppButton
      v-if="showNav && items.length > 1"
      class="app-image-carousel__nav"
      variant="ghost"
      icon
      :width="32"
      :disabled="!canNext"
      aria-label="다음 이미지"
      @click="next"
    >
      <Icon name="chevron_right" :size="32" color="var(--color-neutral-gray-500)" />
    </AppButton>
  </div>
</template>

<script setup lang="ts" generic="T">
import { computed, ref, watch } from 'vue'

import { downloadFile } from '@/apis/files/fileApi'
import { useFileObjectUrlCache } from '@/composables/useFileObjectUrlCache'

import AppButton from './AppButton.vue'
import Icon from './Icon.vue'
import Typography from './Typography.vue'

type SlideTransition = 'app-image-carousel-slide-next' | 'app-image-carousel-slide-prev'

interface AppImageCarouselProps<T> {
  items: readonly T[]
  getFileId: (item: T) => number
  itemKey?: (item: T, index: number) => string | number
  getAlt?: (item: T) => string
  activeIndex?: number
  height?: string
  loop?: boolean
  showCount?: boolean
  showNav?: boolean
}

const props = withDefaults(defineProps<AppImageCarouselProps<T>>(), {
  itemKey: undefined,
  getAlt: undefined,
  activeIndex: 0,
  height: '100%',
  loop: false,
  showCount: false,
  showNav: true,
})

const emit = defineEmits<{
  'update:activeIndex': [index: number]
  change: [activeIndex: number, oldIndex: number]
}>()

const { getObjectUrl, revokeExcept } = useFileObjectUrlCache()
const activeUrl = ref<string>()
const slideDirection = ref<SlideTransition>('app-image-carousel-slide-next')
// prev/next/setActiveItem 호출 시 의도된 방향. watch가 이걸 우선 적용 후 비운다.
let manualDirection: 'next' | 'prev' | null = null

const activeItem = computed<T | undefined>(() => props.items[props.activeIndex])
const activeAlt = computed(() => {
  const item = activeItem.value
  return item && props.getAlt ? props.getAlt(item) : ''
})
const activeKey = computed<string | number>(() => {
  const item = activeItem.value
  if (!item) return props.activeIndex
  return props.itemKey ? props.itemKey(item, props.activeIndex) : props.getFileId(item)
})
const canPrev = computed(() => props.loop || props.activeIndex > 0)
const canNext = computed(() => props.loop || props.activeIndex < props.items.length - 1)

// 활성 슬라이드의 blob만 lazy fetch. 캐시 hit 시 재다운로드 없이 즉시 반환.
watch(
  () => activeItem.value,
  async (item) => {
    if (!item) {
      activeUrl.value = undefined
      return
    }
    const fileId = props.getFileId(item)
    if (!fileId) {
      activeUrl.value = undefined
      return
    }

    const url = await getObjectUrl(fileId, async () => {
      try {
        return await downloadFile(fileId)
      } catch {
        // 개별 fetch 실패는 무시
        return undefined
      }
    })

    // await 중 활성 아이템이 바뀌었으면 stale 결과 폐기
    if (activeItem.value !== item) return

    activeUrl.value = url
  },
  { immediate: true },
)

// items 갱신 시 더 이상 없는 fileId만 revoke. 신규 fetch는 위 활성 슬라이드 watch가 담당.
watch(
  () => props.items,
  (items) => {
    const validIds = items
      .map((item) => props.getFileId(item))
      .filter((id): id is number => typeof id === 'number' && id > 0)
    revokeExcept(validIds)
  },
)

watch(
  () => props.activeIndex,
  (newIndex, oldIndex) => {
    if (manualDirection !== null) {
      slideDirection.value =
        manualDirection === 'next'
          ? 'app-image-carousel-slide-next'
          : 'app-image-carousel-slide-prev'
      manualDirection = null
      return
    }
    slideDirection.value =
      newIndex > oldIndex ? 'app-image-carousel-slide-next' : 'app-image-carousel-slide-prev'
  },
)

function changeTo(index: number, direction: 'next' | 'prev'): void {
  if (index === props.activeIndex) return
  manualDirection = direction
  const old = props.activeIndex
  emit('update:activeIndex', index)
  emit('change', index, old)
}

function prev(): void {
  const total = props.items.length
  if (total === 0) return

  if (props.activeIndex > 0) {
    changeTo(props.activeIndex - 1, 'prev')
  } else if (props.loop) {
    changeTo(total - 1, 'prev')
  }
}

function next(): void {
  const total = props.items.length
  if (total === 0) return

  if (props.activeIndex < total - 1) {
    changeTo(props.activeIndex + 1, 'next')
  } else if (props.loop) {
    changeTo(0, 'next')
  }
}

function setActiveItem(index: number): void {
  if (index < 0 || index >= props.items.length) return
  changeTo(index, index > props.activeIndex ? 'next' : 'prev')
}

defineExpose({ next, prev, setActiveItem })
</script>

<style scoped lang="scss">
.app-image-carousel {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.app-image-carousel__nav {
  flex: none;
}

.app-image-carousel__frame {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  background: var(--color-neutral-gray-150);
  border-radius: 8px;
}

.app-image-carousel__image {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.app-image-carousel__count {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 28px;
  padding: 0 12px;
  background: var(--color-neutral-gray-700);
  border-radius: 16px;
}

// 다음 이동: 새 이미지가 오른쪽 → 가운데, 이전 이미지가 가운데 → 왼쪽
.app-image-carousel-slide-next-enter-active,
.app-image-carousel-slide-next-leave-active,
.app-image-carousel-slide-prev-enter-active,
.app-image-carousel-slide-prev-leave-active {
  transition: transform 0.3s ease;
}

.app-image-carousel-slide-next-enter-from {
  transform: translateX(100%);
}

.app-image-carousel-slide-next-leave-to {
  transform: translateX(-100%);
}

// 이전 이동: 반대 방향
.app-image-carousel-slide-prev-enter-from {
  transform: translateX(-100%);
}

.app-image-carousel-slide-prev-leave-to {
  transform: translateX(100%);
}
</style>
