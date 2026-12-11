<template>
  <section class="map-upload-panel">
    <div class="map-upload-panel__toolbar">
      <Typography
        class="map-upload-panel__target-name"
        variant="label-lg-b"
        color="var(--color-neutral-gray-900)"
        ellipsis
      >
        {{ targetName }}
      </Typography>
      <div class="map-upload-panel__field">
        <Typography
          class="map-upload-panel__field-label"
          variant="body-md-m"
          color="var(--color-neutral-gray-700)"
        >
          도면명
        </Typography>
        <AppInput
          v-model="drawingName"
          size="sm"
          :width="180"
          :disabled="!targetId || loading"
          placeholder="도면명을 입력하세요"
        />
      </div>
      <div class="map-upload-panel__field">
        <Typography
          class="map-upload-panel__field-label"
          variant="body-md-m"
          color="var(--color-neutral-gray-700)"
        >
          순서
        </Typography>
        <AppSelect
          v-model="drawingOrder"
          size="sm"
          :width="180"
          :options="drawingOrderOptions"
          :disabled="!targetId || loading || drawingOrderOptions.length === 0"
          placeholder="순서"
        />
      </div>
      <div class="map-upload-panel__field">
        <Typography
          class="map-upload-panel__field-label"
          variant="body-md-m"
          color="var(--color-neutral-gray-700)"
        >
          파일명
        </Typography>
        <AppInput
          :model-value="selectedFileName"
          size="sm"
          :width="180"
          disabled
          placeholder="파일명"
        />
      </div>
    </div>

    <MapStage
      v-model:markers="markers"
      v-model:active-marker-link-id="activeMarkerLinkId"
      :target-id="targetId"
      :preview-url="previewUrl"
      :preview-loading="previewLoading"
      :drawing-name="drawingName"
      :active-index="activeImageIndex"
      :total="mapImageCount"
      :navigable="hasMultipleImages"
      :uploading="uploading"
      :list-loading="loading"
      :load-error="loadError"
      @prev="prevImage"
      @next="nextImage"
      @upload="openFilePicker"
      @drop-file="handleDroppedFile"
    />

    <div class="map-upload-panel__actions">
      <AppButton
        variant="line"
        tone="primary"
        size="xl"
        full-width
        :disabled="!targetId || uploading"
        @click="openFilePicker"
      >
        업로드
      </AppButton>
      <AppButton
        variant="line"
        tone="danger"
        size="xl"
        full-width
        :disabled="!canDelete"
        :loading="deleting"
        @click="deleteCurrentMapImage"
      >
        삭제
      </AppButton>
      <AppButton
        size="xl"
        full-width
        :disabled="!canSave"
        :loading="saving"
        @click="saveMapImageAndAreas"
      >
        저장
      </AppButton>
    </div>
  </section>
</template>

<script setup lang="ts">
import { AppButton, AppInput, AppSelect, Typography } from '@/components/app'

import { useMapEditor } from '../composables/useMapEditor'
import MapStage from './MapStage.vue'

defineProps<{
  targetId?: number
  targetName: string
}>()

const {
  markers,
  activeMarkerLinkId,
  activeImageIndex,
  selectedFileName,
  previewUrl,
  previewLoading,
  drawingName,
  drawingOrder,
  loading,
  loadError,
  uploading,
  hasMultipleImages,
  mapImageCount,
  drawingOrderOptions,
  openFilePicker,
  handleDroppedFile,
  prevImage,
  nextImage,
  saving,
  deleting,
  canSave,
  canDelete,
  saveMapImageAndAreas,
  deleteCurrentMapImage,
} = useMapEditor()
</script>

<style scoped lang="scss">
.map-upload-panel {
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__toolbar {
    flex: 0 0 auto;
    min-width: 0;
    display: grid;
    grid-template-columns: minmax(120px, 1fr) repeat(3, auto);
    align-items: center;
    gap: 16px;
  }

  &__target-name {
    min-width: 0;
  }

  &__field {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    gap: 16px;
    min-width: 0;
  }

  &__field-label {
    flex: 0 0 auto;
  }

  &__actions {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }
}
</style>
