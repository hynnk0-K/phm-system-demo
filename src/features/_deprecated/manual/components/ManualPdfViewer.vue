<template>
  <div class="manual-pdf-viewer">
    <VuePdfApp
      v-if="sourceUrl"
      :key="sourceUrl"
      class="manual-pdf-viewer__app"
      :pdf="sourceUrl"
      :file-name="fileName"
      :config="viewerConfig"
      page-scale="page-width"
      theme="light"
      :title="false"
    />

    <div v-else class="manual-pdf-viewer__state">
      <Typography as="p" variant="headline-md" color="var(--color-neutral-gray-500)">
        메뉴얼을 선택해 주세요
      </Typography>
    </div>
  </div>
</template>

<script setup lang="ts">
import 'vue3-pdf-app/dist/icons/main.css'

import VuePdfApp from 'vue3-pdf-app'

import { Typography } from '@/components/app'

type ToolbarConfigValue = boolean | ToolbarConfig | undefined

interface ToolbarConfig {
  [key: string]: ToolbarConfigValue
}

defineProps<{
  sourceUrl?: string
  fileName?: string
}>()

const viewerConfig: ToolbarConfig = {
  secondaryToolbar: {
    secondaryOpenFile: false,
  },
  toolbar: {
    toolbarViewerRight: {
      openFile: false,
    },
  },
}
</script>

<style scoped lang="scss">
.manual-pdf-viewer {
  min-width: 0;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background-color: var(--color-neutral-white);
  border: 1px solid rgb(50 50 50 / 10%);
  border-radius: 8px;

  &__app {
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  &__state {
    height: 100%;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background-color: #f7f9fc;
  }

  :deep(.pdf-app) {
    --pdf-app-background-color: #f7f9fc;
    --pdf-toolbar-color: #626872;
    --pdf-toolbar-font-color: var(--color-neutral-white);
    --pdf-toolbar-sidebar-color: #626872;
    --pdf-button-hover-font-color: var(--color-neutral-white);
    --pdf-button-toggled-color: var(--color-primary-500);
    --pdf-input-color: var(--color-neutral-white);
    --pdf-input-font-color: var(--color-neutral-gray-900);
    --pdf-loading-bar-color: var(--color-primary-500);
    --pdf-loading-bar-secondary-color: var(--color-primary-300);
    width: 100%;
    height: 100%;
    min-height: 0;
    border-radius: 8px;
  }

  :deep(.pdf-app #outerContainer) {
    background-color: #f7f9fc;
    border-radius: 8px;
  }

  :deep(.pdf-app #viewerContainer) {
    background-color: var(--color-neutral-white);
    border-top: 1px solid #cdcfd1;
  }

  :deep(.pdf-app #toolbarViewerRight) {
    height: 32px;
    display: flex;
    align-items: center;
  }

  :deep(.pdf-app #toolbarViewerRight > *) {
    float: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: 0;
    margin-bottom: 0;
  }

  :deep(.pdf-app #toolbarViewerRight .bookmark) {
    padding-top: 2px;
  }

  :deep(.pdf-app #viewer) {
    min-height: 100%;
    padding: 10px 16px 24px 32px;
    background-color: var(--color-neutral-gray-200);
  }

  :deep(.pdf-app .pdfViewer .page) {
    margin: 0 auto 10px;
    overflow: visible;
    background-clip: border-box;
    border: 0;
    border-image: none;
    box-shadow: none;
  }

  :deep(.pdf-app .pdfViewer .canvasWrapper),
  :deep(.pdf-app .pdfViewer .page canvas) {
    box-shadow: none;
  }
}
</style>
