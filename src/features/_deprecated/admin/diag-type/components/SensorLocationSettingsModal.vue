<template>
  <AppModal
    :model-value="modelValue"
    title="센서 위치 설정"
    width="min(1400px, calc(100vw - 32px))"
    :show-cancel="false"
    :show-confirm="false"
    @open="handleOpen"
    @closed="handleClosed"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="sensor-location-settings-modal">
      <div class="sensor-location-settings-modal__top">
        <div class="sensor-location-settings-modal__table-panel">
          <AppTable
            v-model:page="page"
            v-model:page-size="pageSize"
            :columns="columns"
            :data="modalSensorRows"
            :total="modalSensorRows.length"
            :loading="sensorLoading"
            :selected-row-ids="selectedSensorId ? [selectedSensorId] : []"
            :get-row-id="(row) => row.id"
            row-clickable
            hide-footer
            empty-text="등록된 센서가 없습니다."
            @row-click="selectSensor"
          />
        </div>

        <div class="sensor-location-settings-modal__chip-board" aria-label="센서 위치 목록">
          <button
            v-for="(row, index) in modalSensorRows"
            :key="row.id"
            type="button"
            class="sensor-location-settings-modal__chip"
            :class="{ 'sensor-location-settings-modal__chip--active': row.id === selectedSensorId }"
            :style="getSensorStatusStyle(row.status)"
            :aria-label="`${row.nameKo || '센서'} 위치 선택`"
            @click="selectSensor(row)"
          >
            {{ sensorNumber(row, index) }}
          </button>
        </div>
      </div>

      <section class="sensor-location-settings-modal__image-section" aria-label="센서 위치 이미지">
        <div class="sensor-location-settings-modal__image-header">
          <Typography variant="label-lg-b" color="var(--color-neutral-gray-900)" line-height="1">
            ({{ activeImageIndex + 1 }}/{{ imageRows.length || 1 }})
          </Typography>

          <div class="sensor-location-settings-modal__image-actions">
            <div class="sensor-location-settings-modal__fit-control">
              <Typography
                as="span"
                variant="label-sm-r"
                color="var(--color-neutral-gray-500)"
                line-height="1"
                nowrap
              >
                사진조정
              </Typography>
              <AppButtonGroup v-model="imageFit" :items="imageFitItems" size="sm" full-width />
            </div>
            <AppButton size="sm" @click="close">센서 위치 저장</AppButton>
          </div>
        </div>

        <div class="sensor-location-settings-modal__image-stage">
          <AppImageCarousel
            v-if="imageRows.length"
            v-model:active-index="activeImageIndex"
            :items="imageRows"
            :get-file-id="(row) => row.fileId"
            :item-key="(row) => row.id"
            :get-alt="(row) => row.imageName || '스테이션 이미지'"
            height="100%"
            loop
          />
          <div v-else class="sensor-location-settings-modal__image-placeholder">
            <Typography variant="body-md-m" color="var(--color-neutral-gray-500)">
              등록된 스테이션 이미지가 없습니다.
            </Typography>
          </div>

          <button
            v-for="marker in visibleMarkers"
            :key="marker.id"
            type="button"
            class="sensor-location-settings-modal__marker"
            :class="{
              'sensor-location-settings-modal__marker--active': marker.id === selectedSensorId,
            }"
            :style="getMarkerStyle(marker)"
            :aria-label="`${marker.label}번 센서 선택`"
            @click="selectSensorById(marker.id)"
          >
            {{ marker.label }}
          </button>
        </div>
      </section>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { getMapImageList, type MapImageResponse } from '@/apis/mapImages/mapImageApi'
import { getSensorListAll, type SensorResponse } from '@/apis/sensors/sensorApi'
import { AppButton, AppButtonGroup, AppImageCarousel, AppModal, Typography } from '@/components/app'
import { AppTable, type AppTableColumn } from '@/components/data-table'
import {
  type HealthStatus,
  healthStatusColors,
  healthStatusStrokeColors,
  normalizeHealthStatus,
} from '@/constants/healthStatus'
import { callApi } from '@/utils/api/callApi'

type ImageFit = 'fill' | 'fit' | 'stretch'

interface SensorLocationRow {
  id: number
  nameKo: string
  sortOrder: string
  status: HealthStatus
}

interface ImageRow {
  id: number
  fileId: number
  imageName: string
}

interface SensorMarker {
  id: number
  label: string
  status: HealthStatus
  left: number
  top: number
}

const props = defineProps<{
  modelValue: boolean
  equipmentDiagId?: number
  stationNodeId?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const imageFitItems = [
  { label: 'Fill', value: 'fill' },
  { label: 'Fit', value: 'fit' },
  { label: 'Stretch', value: 'stretch' },
]

const imageFit = ref<ImageFit>('fill')
const imageRows = ref<ImageRow[]>([])
const activeImageIndex = ref(0)
const selectedSensorId = ref<number>()
const modalSensorRows = ref<SensorLocationRow[]>([])
const sensorLoading = ref(false)
const page = ref(1)
const pageSize = ref(20)

const columns: AppTableColumn<SensorLocationRow>[] = [
  { accessorKey: 'nameKo', header: '센서명' },
  { accessorKey: 'sortOrder', header: '순서', width: 72 },
]

const visibleMarkers = computed<SensorMarker[]>(() =>
  modalSensorRows.value.slice(0, 12).map((row, index) => ({
    id: row.id,
    label: sensorNumber(row, index),
    status: row.status,
    left: markerPositions[index]?.left ?? 50,
    top: markerPositions[index]?.top ?? 50,
  })),
)

const markerPositions = [
  { left: 18, top: 32 },
  { left: 35, top: 34 },
  { left: 54, top: 31 },
  { left: 72, top: 34 },
  { left: 84, top: 36 },
  { left: 28, top: 68 },
  { left: 58, top: 67 },
  { left: 44, top: 48 },
  { left: 66, top: 50 },
  { left: 76, top: 62 },
  { left: 22, top: 52 },
  { left: 88, top: 52 },
]

watch(
  modalSensorRows,
  (next) => {
    if (!next.length) {
      selectedSensorId.value = undefined
      return
    }

    if (!selectedSensorId.value || !next.some((row) => row.id === selectedSensorId.value)) {
      selectedSensorId.value = next[0]?.id
    }
  },
  { immediate: true },
)

function mapImageToRow(image: MapImageResponse): ImageRow {
  return {
    id: image.id,
    fileId: image.fileId,
    imageName: image.originalName ?? image.title ?? `이미지 ${image.id}`,
  }
}

function mapSensorToRow(sensor: SensorResponse): SensorLocationRow {
  return {
    id: sensor.id ?? 0,
    nameKo: sensor.nameKo ?? sensor.tagName ?? '',
    sortOrder: toDisplayValue(sensor.sortOrder),
    status: normalizeHealthStatus(sensor.calculatedStatus ?? sensor.status),
  }
}

function toDisplayValue(value: number | undefined): string {
  return value === undefined || value === null ? '' : String(value)
}

function sensorNumber(row: SensorLocationRow, index: number): string {
  return row.sortOrder || String(index + 1)
}

function selectSensor(row: SensorLocationRow): void {
  selectedSensorId.value = row.id
}

function selectSensorById(id: number): void {
  selectedSensorId.value = id
}

async function handleOpen(): Promise<void> {
  page.value = 1
  await Promise.all([fetchSensors(), fetchImages()])
}

function handleClosed(): void {
  modalSensorRows.value = []
  imageRows.value = []
  selectedSensorId.value = undefined
  activeImageIndex.value = 0
  imageFit.value = 'fill'
}

async function fetchImages(): Promise<void> {
  if (!props.stationNodeId) {
    imageRows.value = []
    return
  }

  const result = await callApi(
    () =>
      getMapImageList({
        targetType: 'S',
        targetId: props.stationNodeId,
        page: 0,
        size: 20,
        sort: ['sortOrder,asc'],
      }),
    { errorToast: { text: '스테이션 이미지를 불러오지 못했습니다.' } },
  )

  imageRows.value = result ? result.data.map(mapImageToRow) : []
  activeImageIndex.value = 0
}

async function fetchSensors(): Promise<void> {
  if (!props.equipmentDiagId) {
    modalSensorRows.value = []
    return
  }

  sensorLoading.value = true
  const result = await callApi(
    () =>
      getSensorListAll({
        equipmentDiagId: props.equipmentDiagId,
      }),
    { errorToast: { text: '센서 목록을 불러오지 못했습니다.' } },
  )
  sensorLoading.value = false

  modalSensorRows.value = result
    ? [...result]
        .sort(
          (a, b) =>
            (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER),
        )
        .map(mapSensorToRow)
    : []
}

function close(): void {
  emit('update:modelValue', false)
}

function getSensorStatusStyle(status: HealthStatus): Record<string, string> {
  return {
    '--sensor-location-status-color': healthStatusColors[status],
    '--sensor-location-status-border-color': healthStatusStrokeColors[status],
  }
}

function getMarkerStyle(marker: SensorMarker): Record<string, string> {
  return {
    left: `${marker.left}%`,
    top: `${marker.top}%`,
    ...getSensorStatusStyle(marker.status),
  }
}
</script>

<style scoped lang="scss">
.sensor-location-settings-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  height: min(860px, calc(100vh - 128px));

  &__top {
    display: flex;
    align-items: stretch;
    gap: 8px;
    flex: 0 0 240px;
    min-height: 0;
    width: 100%;
  }

  &__table-panel {
    display: flex;
    flex: 0 0 400px;
    width: 400px;
    height: 100%;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    border-radius: 8px;
  }

  &__chip-board {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-start;
    gap: 8px;
    flex: 1 1 auto;
    min-height: 0;
    padding: 8px;
    overflow: auto;
    background-color: var(--color-neutral-gray-700);
    border-radius: 8px;
  }

  &__chip,
  &__marker {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    color: var(--color-neutral-white);
    background-color: var(--sensor-location-status-color);
    border: 2.824px solid var(--sensor-location-status-border-color);
    border-radius: 999px;
    cursor: pointer;
  }

  &__chip--active,
  &__marker--active {
    box-shadow: 0 0 0 3px rgb(255 255 255 / 70%);
  }

  &__image-section {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 12px;
    min-height: 0;
    overflow: hidden;
    padding: 16px;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-border);
    border-radius: 8px;
  }

  &__image-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-shrink: 0;
  }

  &__image-actions {
    display: flex;
    align-items: center;
    gap: 32px;
  }

  &__fit-control {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 280px;
  }

  &__image-stage {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden;
    border-radius: 8px;
  }

  &__image-placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    min-height: 0;
    background:
      linear-gradient(90deg, rgb(255 255 255 / 70%) 0 0),
      repeating-linear-gradient(
        0deg,
        var(--color-neutral-gray-100),
        var(--color-neutral-gray-100) 28px,
        var(--color-neutral-gray-150) 28px,
        var(--color-neutral-gray-150) 56px
      );
    border-radius: 8px;
  }

  &__marker {
    position: absolute;
    transform: translate(-50%, -50%);
    width: 40px;
    height: 40px;
    font-size: 12px;
    box-shadow: 0 0 12px rgb(255 255 255 / 80%);
  }

  &__image-stage :deep(.app-image-carousel) {
    height: 100%;
    max-height: 100%;
  }

  &__image-stage :deep(.app-image-carousel__frame) {
    max-height: 100%;
  }

  &__table-panel :deep(.data-table) {
    height: 100%;
  }

  &__table-panel :deep(.data-table__scroll) {
    height: 100%;
  }

  &__table-panel :deep(.data-table__table) {
    height: 100%;
  }
}
</style>
