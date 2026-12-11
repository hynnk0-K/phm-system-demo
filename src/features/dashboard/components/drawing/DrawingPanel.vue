<template>
  <section class="drawing-panel" aria-label="그룹 노드 도면">
    <div v-if="showToolbar" class="drawing-panel__toolbar">
      <div class="drawing-panel__location">
        <AppButton
          variant="line"
          size="xs"
          aria-label="이전 그룹으로 이동"
          class="drawing-panel__back"
          @click="goBack"
        >
          <Icon name="chevron_left" :size="24" color="var(--color-neutral-gray-700)" />
        </AppButton>
        <Typography variant="body-lg-m" color="var(--color-neutral-gray-800)" nowrap>
          {{ title }}
        </Typography>
        <span class="drawing-panel__dot" aria-hidden="true" />
        <Typography variant="body-lg-m" color="var(--color-primary-500)" nowrap>
          {{ displayFloorTitle }}
        </Typography>
        <Typography variant="body-lg-m" color="var(--color-neutral-gray-700)" nowrap>
          (<Typography as="span" variant="body-lg-m" color="var(--color-primary-500)">
            {{ displayFloorIndex }}
          </Typography>
          /{{ displayFloorCount }})
        </Typography>
      </div>

      <label class="drawing-panel__widget-toggle">
        <Typography variant="body-lg-m" color="var(--color-neutral-gray-500)" nowrap>
          위젯
        </Typography>
        <AppSwitch v-model="isWidgetVisible" aria-label="위젯 표시" />
      </label>
    </div>

    <DrawingMap
      v-model:active-index="activeImageIndex"
      :images="plantMapImages"
      :loading="loading"
      :show-widgets="isWidgetVisible"
      :active-link-id="activeLinkId"
      :unit-status-widget="unitStatusWidget"
      :widget-station-id="widgetStationId"
      @select-item="emit('select-item', $event)"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import { getPlantMap, type PlantMapImageResponse } from '@/apis/dashboard/dashboardApi'
import { AppButton, AppSwitch, Icon, Typography } from '@/components/app'
import { useAutoRefresh } from '@/composables/useAutoRefresh'
import { callApi } from '@/utils/api/callApi'

import DrawingMap from './DrawingMap.vue'

const props = withDefaults(
  defineProps<{
    nodeId?: number
    title?: string
    showToolbar?: boolean
    activeLinkId?: number
    unitStatusWidget?: boolean
    widgetStationId?: number
  }>(),
  {
    nodeId: undefined,
    title: '',
    showToolbar: true,
    activeLinkId: undefined,
    unitStatusWidget: false,
    widgetStationId: undefined,
  },
)

const emit = defineEmits<{
  'update:header-info': [
    value: {
      floorTitle: string
      floorIndex: number
      floorCount: number
    },
  ]
  'select-item': [nodeId: number]
}>()

const router = useRouter()
const isWidgetVisible = ref(true)
const loading = ref(false)
const plantMapImages = ref<PlantMapImageResponse[]>([])
const activeImageIndex = ref(0)
let requestSequence = 0

const currentImage = computed(() => plantMapImages.value[activeImageIndex.value])

const displayFloorTitle = computed(() => currentImage.value?.title ?? '')
const displayFloorCount = computed(() => plantMapImages.value.length)
const displayFloorIndex = computed(() =>
  plantMapImages.value.length === 0 ? 0 : activeImageIndex.value + 1,
)

const goBack = () => {
  router.back()
}

async function fetchPlantMap(nodeId: number | undefined): Promise<void> {
  requestSequence += 1
  const sequence = requestSequence

  if (!nodeId) {
    plantMapImages.value = []
    return
  }

  const nextImages = await callApi(() => getPlantMap(nodeId), {
    loading,
    errorToast: { text: '도면 정보를 불러오지 못했습니다.' },
  })

  if (sequence !== requestSequence) {
    return
  }

  plantMapImages.value = nextImages ?? []
}

watch(
  () => props.nodeId,
  async (nodeId) => {
    // 그룹 노드가 바뀌면 첫 번째 층부터 다시 본다.
    activeImageIndex.value = 0
    await fetchPlantMap(nodeId)
  },
  { immediate: true },
)

useAutoRefresh(() => fetchPlantMap(props.nodeId))

watch(
  [displayFloorTitle, displayFloorIndex, displayFloorCount],
  ([floorTitle, floorIndex, floorCount]) => {
    emit('update:header-info', { floorTitle, floorIndex, floorCount })
  },
  { immediate: true },
)
</script>

<style scoped lang="scss">
.drawing-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  min-width: 0;
  min-height: 0;
  padding: 12px 16px 16px;

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex: 0 0 auto;
    width: 100%;
  }

  &__location,
  &__widget-toggle {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  &__location {
    gap: 8px;
  }

  &__widget-toggle {
    gap: 8px;
  }

  &__back {
    padding: 4px;
  }

  &__dot {
    flex: 0 0 auto;
    width: 2px;
    height: 2px;
    background-color: var(--color-neutral-gray-400);
    border-radius: 50%;
  }
}
</style>
