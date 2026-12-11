<template>
  <ContentSection title="설비 이미지" class="image-panel">
    <template #header-left>
      <template v-if="activeImage">
        <span class="image-panel__dot" aria-hidden="true" />
        <Typography variant="label-lg-m" color="var(--color-neutral-gray-700)" nowrap>
          {{ activeImage.equipmentName }}
        </Typography>
        <Typography variant="label-lg-sb" color="var(--color-neutral-gray-500)" nowrap>
          ({{ activeIndex + 1 }}/{{ images.length }})
        </Typography>
      </template>
    </template>

    <!-- 이미지 영역이 좁아서 좌우 화살표 대신 헤더에 둔다. (캐러셀 기본 화살표는 이미지 옆 자리를 차지) -->
    <template v-if="images.length > 1" #header-right>
      <AppButton
        variant="ghost"
        icon
        :width="32"
        aria-label="이전 이미지"
        @click="carousel?.prev()"
      >
        <Icon name="chevron_left" :size="24" color="var(--color-neutral-gray-500)" />
      </AppButton>
      <AppButton
        variant="ghost"
        icon
        :width="32"
        aria-label="다음 이미지"
        @click="carousel?.next()"
      >
        <Icon name="chevron_right" :size="24" color="var(--color-neutral-gray-500)" />
      </AppButton>
    </template>

    <div class="image-panel__frame">
      <AppSkeleton v-if="loading" variant="image" />

      <AppImageCarousel
        v-else-if="images.length > 0"
        ref="carousel"
        v-model:active-index="activeIndex"
        loop
        :items="images"
        :get-file-id="(image) => image.fileId"
        :item-key="(image) => image.key"
        :get-alt="(image) => image.title"
        :show-nav="false"
      />

      <div v-else class="image-panel__empty">
        <Icon name="photo_library" :size="32" color="var(--color-neutral-gray-500)" />
        <Typography variant="body-sm-r" color="var(--color-neutral-gray-600)">
          {{ hasSelection ? '등록된 설비사진이 없습니다.' : '목록에서 데이터를 선택해 주세요.' }}
        </Typography>
      </div>
    </div>
  </ContentSection>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'

import { getMapImageList } from '@/apis/mapImages/mapImageApi'
import { AppButton, AppImageCarousel, AppSkeleton, Icon, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { callApi } from '@/utils/api/callApi'

import type { MultiDataSelection } from '../types'

/**
 * 체크한 설비들의 사진을 체크한 순서대로 이어 붙인 캐러셀.
 * 새로 체크하면 그 설비의 사진으로 이동하고, 앞서 체크한 설비는 이전으로 넘겨 볼 수 있다.
 */
const props = defineProps<{
  selections: MultiDataSelection[]
}>()

interface EquipmentImage {
  key: string
  equipmentId: number
  equipmentName: string
  fileId: number
  title: string
}

const carousel = useTemplateRef<{ prev: () => void; next: () => void }>('carousel')

// 설비별 사진 목록 캐시. 체크를 껐다 켜도 다시 받지 않는다.
const imagesByEquipment = ref(new Map<number, { fileId: number; title: string }[]>())
const activeIndex = ref(0)
const loading = ref(false)

const hasSelection = computed(() => props.selections.length > 0)

// 체크한 순서대로 설비를 나열한다. 같은 설비의 데이터를 여러 개 체크해도 한 번만 들어간다.
const equipments = computed(() => {
  const found = new Map<number, string>()
  props.selections.forEach((selection) => {
    if (!found.has(selection.equipmentId)) found.set(selection.equipmentId, selection.equipmentName)
  })

  return [...found].map(([equipmentId, equipmentName]) => ({ equipmentId, equipmentName }))
})

const images = computed<EquipmentImage[]>(() =>
  equipments.value.flatMap((equipment) =>
    (imagesByEquipment.value.get(equipment.equipmentId) ?? []).map((image) => ({
      key: `${equipment.equipmentId}-${image.fileId}`,
      equipmentId: equipment.equipmentId,
      equipmentName: equipment.equipmentName,
      fileId: image.fileId,
      title: image.title,
    })),
  ),
)

const activeImage = computed(() => images.value[activeIndex.value])

watch(equipments, load, { immediate: true })

async function load(): Promise<void> {
  const missing = equipments.value.filter(
    (equipment) => !imagesByEquipment.value.has(equipment.equipmentId),
  )

  if (missing.length > 0) {
    await callApi(
      () =>
        Promise.all(
          missing.map(async (equipment) => {
            const result = await getMapImageList({
              targetType: 'E',
              targetId: equipment.equipmentId,
              size: 100,
              sort: ['sortOrder,asc'],
            })

            imagesByEquipment.value.set(
              equipment.equipmentId,
              result.data.map((image) => ({
                fileId: image.fileId,
                title: image.title || '설비사진',
              })),
            )
          }),
        ),
      { loading, errorToast: { text: '설비사진을 불러오지 못했습니다.' } },
    )
  }

  focusLatestEquipment()
}

// 가장 최근에 체크한 설비의 첫 사진을 보여준다. 사진이 없는 설비면 자리를 유지한다.
function focusLatestEquipment(): void {
  const latest = equipments.value.at(-1)
  const index = latest
    ? images.value.findIndex((image) => image.equipmentId === latest.equipmentId)
    : -1

  if (index >= 0) {
    activeIndex.value = index
    return
  }

  activeIndex.value = Math.min(activeIndex.value, Math.max(images.value.length - 1, 0))
}
</script>

<style scoped lang="scss">
.image-panel {
  flex: 1 1 0;
  min-width: 0;

  // 설비 이미지와 설비명 사이 구분점
  &__dot {
    flex-shrink: 0;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-500);
    border-radius: 50%;
  }

  &__frame {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
    background-color: var(--color-secondary-navy-200);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
}
</style>
