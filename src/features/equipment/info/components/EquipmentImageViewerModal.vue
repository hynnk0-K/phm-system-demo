<template>
  <AppModal
    :model-value="modelValue"
    :title="equipmentName"
    width="986px"
    :show-cancel="false"
    :show-confirm="false"
    @closed="handleClosed"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="equipment-image-viewer-modal">
      <aside class="equipment-image-viewer-modal__thumb-list" aria-label="설비사진 목록">
        <template v-if="loading">
          <div
            v-for="n in 3"
            :key="`thumb-skeleton-${n}`"
            class="equipment-image-viewer-modal__thumb-skeleton"
          >
            <AppSkeleton variant="image" />
          </div>
        </template>
        <button
          v-for="(image, index) in resolvedImages"
          v-else
          :key="image.id"
          class="equipment-image-viewer-modal__thumb"
          :class="{ 'equipment-image-viewer-modal__thumb--active': activeIndex === index }"
          type="button"
          @click="setActiveImage(index)"
        >
          <img
            v-if="image.imageUrl"
            class="equipment-image-viewer-modal__thumb-image"
            :src="image.imageUrl"
            :alt="image.label"
          />
          <span v-else class="equipment-image-viewer-modal__placeholder">
            <Icon name="image" :size="28" color="var(--color-neutral-gray-500)" />
          </span>
          <span class="equipment-image-viewer-modal__thumb-label">
            <Typography variant="body-md-sb" color="var(--color-neutral-white)" line-height="1">
              {{ image.label }}
            </Typography>
          </span>
        </button>
      </aside>

      <section class="equipment-image-viewer-modal__preview" aria-label="설비사진 미리보기">
        <div class="equipment-image-viewer-modal__stage">
          <div v-if="loading" class="equipment-image-viewer-modal__skeleton">
            <AppSkeleton variant="image" />
          </div>
          <img
            v-else-if="activeImage?.imageUrl"
            class="equipment-image-viewer-modal__image"
            :src="activeImage.imageUrl"
            :alt="activeImage.label"
            :style="{ transform: `scale(${zoomScale})` }"
          />
          <div v-else class="equipment-image-viewer-modal__empty">
            <Icon
              :name="hasImages ? 'broken_image' : 'photo_library'"
              :size="40"
              color="var(--color-neutral-gray-500)"
            />
            <Typography variant="body-md-r" color="var(--color-neutral-gray-600)">
              {{ hasImages ? '설비사진을 불러오지 못했습니다.' : '등록된 설비사진이 없습니다.' }}
            </Typography>
          </div>

          <div
            v-if="!loading && activeImage?.imageUrl"
            class="equipment-image-viewer-modal__zoom"
            aria-label="이미지 확대 비율"
          >
            <button
              class="equipment-image-viewer-modal__zoom-button"
              type="button"
              aria-label="축소"
              @click="zoomOut"
            >
              <Icon name="remove_circle" :size="24" color="var(--color-neutral-white)" />
            </button>
            <Typography
              class="equipment-image-viewer-modal__zoom-value"
              variant="body-md-b"
              color="var(--color-neutral-gray-700)"
              line-height="1"
            >
              {{ zoomPercent }}%
            </Typography>
            <button
              class="equipment-image-viewer-modal__zoom-button"
              type="button"
              aria-label="확대"
              @click="zoomIn"
            >
              <Icon name="add_circle" :size="24" color="var(--color-neutral-white)" />
            </button>
          </div>
        </div>
      </section>
    </div>

    <div class="equipment-image-viewer-modal__footer">
      <div class="equipment-image-viewer-modal__current">
        <AppDivider direction="vertical" />
        <Typography variant="title-md" color="var(--color-neutral-gray-700)" line-height="1.5">
          {{ activeImage?.label ?? '-' }}
        </Typography>
        <Typography variant="title-md" color="var(--color-neutral-gray-500)" line-height="1.5">
          ({{ activeIndex + 1 }}/{{ resolvedImages.length }})
        </Typography>
      </div>

      <div class="equipment-image-viewer-modal__pager" aria-label="설비사진 페이지 이동">
        <button
          class="equipment-image-viewer-modal__pager-button"
          type="button"
          aria-label="이전 이미지"
          :disabled="!canPrev"
          @click="prevImage"
        >
          <Icon name="play_arrow" :size="24" color="currentColor" />
        </button>
        <button
          v-for="(image, index) in resolvedImages"
          :key="`dot-${image.id}`"
          class="equipment-image-viewer-modal__dot"
          :class="{ 'equipment-image-viewer-modal__dot--active': activeIndex === index }"
          type="button"
          :aria-label="`${image.label} 보기`"
          @click="setActiveImage(index)"
        />
        <button
          class="equipment-image-viewer-modal__pager-button equipment-image-viewer-modal__pager-button--next"
          type="button"
          aria-label="다음 이미지"
          :disabled="!canNext"
          @click="nextImage"
        >
          <Icon name="play_arrow" :size="24" color="currentColor" />
        </button>
      </div>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { downloadFile } from '@/apis/files/fileApi'
import { getMapImageList } from '@/apis/mapImages/mapImageApi'
import { AppDivider, AppModal, AppSkeleton, Icon, Typography } from '@/components/app'
import { useFileObjectUrlCache } from '@/composables/useFileObjectUrlCache'
import { callApi } from '@/utils/api/callApi'

interface EquipmentImageViewerItem {
  id: number | string
  label: string
  imageUrl?: string
}

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    equipmentName?: string
    equipmentId?: number
  }>(),
  {
    equipmentName: '설비사진',
    equipmentId: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  closed: []
}>()

const { getObjectUrl, revokeExcept } = useFileObjectUrlCache()

const images = ref<EquipmentImageViewerItem[]>([])
const activeIndex = ref(0)
const zoomPercent = ref(100)
const loading = ref(false)
// 마지막으로 사진을 로드한 설비 id — 같은 설비 재오픈 시 재요청을 건너뛴다.
const loadedEquipmentId = ref<number>()

const resolvedImages = computed<EquipmentImageViewerItem[]>(() =>
  images.value.length ? images.value : [{ id: 'empty', label: '설비사진' }],
)
const activeImage = computed(() => resolvedImages.value[activeIndex.value])
// 사진 목록은 존재하는데 파일 로드만 실패한 경우와 등록 사진 자체가 없는 경우를 구분한다.
const hasImages = computed(() => images.value.length > 0)
const zoomScale = computed(() => zoomPercent.value / 100)
const canPrev = computed(() => activeIndex.value > 0)
const canNext = computed(() => activeIndex.value < resolvedImages.value.length - 1)

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      loadImages()
    }
  },
)

async function loadImages(): Promise<void> {
  const equipmentId = props.equipmentId

  // 같은 설비를 다시 열면 캐시된 결과를 재사용한다(목록 재요청·파일 재다운로드 방지).
  if (equipmentId !== undefined && equipmentId === loadedEquipmentId.value) {
    activeIndex.value = 0
    zoomPercent.value = 100
    return
  }

  activeIndex.value = 0
  zoomPercent.value = 100
  images.value = []
  loadedEquipmentId.value = undefined

  if (!equipmentId) return

  // 목록 조회 + 파일 다운로드 전체를 하나의 로딩으로 묶어 callApi에 위임한다.
  const loaded = await callApi(
    async () => {
      const result = await getMapImageList({
        targetType: 'E',
        targetId: equipmentId,
        size: 100,
        sort: ['sortOrder,asc'],
      })

      revokeExcept(result.data.map((image) => image.fileId))

      return Promise.all(
        result.data.map(async (image) => ({
          id: image.id,
          label: image.title || '설비사진',
          imageUrl: await getObjectUrl(image.fileId, () =>
            callApi(() => downloadFile(image.fileId), { errorToast: false }),
          ),
        })),
      )
    },
    { loading, errorToast: { text: '설비사진을 불러오지 못했습니다.' } },
  )
  if (!loaded) return

  images.value = loaded
  loadedEquipmentId.value = equipmentId
}

function setActiveImage(index: number): void {
  activeIndex.value = index
  zoomPercent.value = 100
}

function prevImage(): void {
  if (!canPrev.value) return
  setActiveImage(activeIndex.value - 1)
}

function nextImage(): void {
  if (!canNext.value) return
  setActiveImage(activeIndex.value + 1)
}

function zoomOut(): void {
  zoomPercent.value = Math.max(50, zoomPercent.value - 10)
}

function zoomIn(): void {
  zoomPercent.value = Math.min(200, zoomPercent.value + 10)
}

function handleClosed(): void {
  activeIndex.value = 0
  zoomPercent.value = 100
  loading.value = false
  // images/ObjectURL 캐시는 유지한다(같은 설비사진 재오픈 시 재요청 방지).
  // 설비 전환 시에는 loadImages의 revokeExcept가 stale 항목만 정리한다.
  emit('closed')
}
</script>

<style scoped lang="scss">
.equipment-image-viewer-modal {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  width: 100%;
  min-height: 0;

  &__thumb-list {
    display: flex;
    flex: 0 0 160px;
    flex-direction: column;
    gap: 16px;
  }

  &__thumb {
    position: relative;
    width: 160px;
    height: 120px;
    padding: 0;
    overflow: hidden;
    background: var(--color-neutral-gray-150);
    border: 0;
    cursor: pointer;

    &--active {
      border: 3px solid var(--color-primary-400);
    }
  }

  &__thumb-skeleton {
    width: 160px;
    height: 120px;
    overflow: hidden;
    background: var(--color-neutral-gray-150);
  }

  &__thumb-image,
  &__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
  }

  &__thumb-label {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 28px;
    background: rgb(0 0 0 / 50%);
  }

  &__preview {
    flex: 1 1 auto;
    min-width: 0;
  }

  &__stage {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: min(678px, 75vh);
    overflow: hidden;
    background: var(--color-neutral-gray-150);
  }

  &__image {
    transform-origin: center;
    transition: transform 0.15s ease;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    justify-content: center;
  }

  &__skeleton {
    width: 100%;
    height: 100%;
  }

  &__zoom {
    position: absolute;
    right: 16px;
    bottom: 16px;
    display: flex;
    gap: 6px;
    align-items: center;
    padding: 4px;
    background: rgb(0 0 0 / 50%);
    border-radius: 6px;
  }

  &__zoom-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    background: transparent;
    border: 0;
    cursor: pointer;
  }

  &__zoom-value {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 43px;
    height: 24px;
    padding: 0 4px;
    background: rgb(255 255 255 / 80%);
    border-radius: 3px;
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    // 기본 footer 없는 모달은 AppModal이 body 하단 padding을 0으로 만들어 직접 아래 여백을 준다.
    padding: 16px 16px 16px 0;
  }

  &__current {
    display: flex;
    gap: 8px;
    align-items: center;
    min-width: 0;
  }

  &__pager {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  &__pager-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    color: var(--color-neutral-gray-300);
    background: transparent;
    border: 0;
    cursor: pointer;
    transform: rotate(180deg);

    &:disabled {
      cursor: default;
      opacity: 0.5;
    }

    &--next {
      transform: none;
    }
  }

  &__dot {
    width: 8px;
    height: 8px;
    padding: 0;
    background: var(--color-neutral-gray-300);
    border: 0;
    border-radius: 999px;
    cursor: pointer;

    &--active {
      width: 24px;
      background: var(--color-primary-500);
    }
  }
}
</style>
