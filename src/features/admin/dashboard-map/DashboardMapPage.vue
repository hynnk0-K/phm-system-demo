<template>
  <ContentSurface class="dashboard-map-page" :padding="16">
    <AppTabs v-model="activeLineType" :items="lineTabs" class="dashboard-map-page__side">
      <template #[activeLineType]>
        <LineListTable
          :key="activeLineType"
          v-model:selected-node-id="selectedNodeId"
          :node-type="activeLineType"
          :tree="mapNodeTree"
          :tree-loading="treeLoading"
          @select-node="selectedNode = $event"
        />
        <ButtonListTable
          :buttons="buttonRows"
          :loading="areasLoading"
          :placeable="canPlaceMarker"
          @select="addButton($event.linkId, $event.title)"
          @remove="removeButton"
          @activate="activateButton"
        />
      </template>
    </AppTabs>

    <MapUploadPanel :target-id="selectedNodeId" :target-name="selectedNode?.name ?? ''" />
  </ContentSurface>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { getMapNodeTree, type MapNodeTreeItem } from '@/apis/mapNodes/mapNodeApi'
import { AppTabs } from '@/components/app'
import { ContentSurface } from '@/components/common/layout'
import { callApi } from '@/utils/api/callApi'

import ButtonListTable, { type ButtonListRow } from './components/ButtonListTable.vue'
import LineListTable, { type LineNodeRow, type LineNodeType } from './components/LineListTable.vue'
import MapUploadPanel from './components/MapUploadPanel.vue'
import { provideMapEditor } from './composables/useMapEditor'

const lineTabs: { label: string; name: LineNodeType }[] = [
  { label: '메인라인', name: 'MAINLINE' },
  { label: '설비', name: 'SUBLINE' },
  { label: '호기', name: 'STATION' },
  { label: '유닛', name: 'UNIT' },
]

const activeLineType = ref<LineNodeType>('MAINLINE')
const selectedNodeId = ref<number>()
const selectedNode = ref<LineNodeRow>()

// 노드 트리는 화면 진입 시 1회만 조회
const mapNodeTree = ref<MapNodeTreeItem[]>([])
const treeLoading = ref(false)

onMounted(async () => {
  const tree = await callApi(
    () =>
      getMapNodeTree({
        isUse: true,
        includeEquipment: true,
        hasEquipment: true,
      }),
    {
      loading: treeLoading,
      errorToast: { text: '노드 트리를 불러오지 못했습니다.' },
    },
  )
  mapNodeTree.value = tree ?? []
})

const {
  markers,
  previewUrl,
  registeredElsewhereLinkIds,
  areasLoading,
  addButton,
  removeButton,
  activateButton,
} = provideMapEditor({
  getTargetId: () => selectedNodeId.value,
  // 유닛 탭에서 설비를 선택하면 설비 도면('E')에 센서 버튼을 저장한다.
  // 스테이션 탭은 호기 도면('S')에 유닛 ID를 MAP_NODE 링크로 저장한다.
  getTargetType: () => (selectedNode.value?.nodeType === 'EQUIPMENT' ? 'E' : 'S'),
  getLinkType: () => (selectedNode.value?.nodeType === 'EQUIPMENT' ? 'SENSOR' : 'MAP_NODE'),
})

const buttonRows = computed<ButtonListRow[]>(() =>
  (selectedNode.value?.buttonNodes ?? []).map((node) => ({
    linkId: node.id,
    title: node.name,
    mapped: markers.value.some((marker) => marker.linkId === node.id),
    registeredElsewhere: registeredElsewhereLinkIds.value.includes(node.id),
  })),
)

// 도면 이미지가 화면에 표시될 때만 마커 배치 가능
const canPlaceMarker = computed(() => Boolean(previewUrl.value))

watch(activeLineType, () => {
  selectedNodeId.value = undefined
  selectedNode.value = undefined
})
</script>

<style scoped lang="scss">
.dashboard-map-page {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(360px, 452px) minmax(0, 1fr);
  gap: 16px;

  &__side {
    min-width: 0;
    min-height: 0;

    :deep(.el-tabs__nav-wrap::after) {
      display: none;
    }

    :deep(.el-tabs__nav) {
      gap: 0;
    }

    :deep(.el-tabs__item) {
      height: 32px;
      color: var(--color-neutral-gray-700);
      font-size: 16px;
      padding: 0 12px !important;
      border-bottom-width: 1px;
    }

    :deep(.el-tabs__item.is-active) {
      color: var(--color-neutral-black);
      border-bottom-color: var(--color-neutral-black);
    }

    :deep(.el-tabs__content) {
      padding-top: 16px;
    }

    :deep(.el-tab-pane) {
      display: grid;
      grid-template-rows: minmax(160px, 1fr) minmax(160px, 1fr);
      gap: 16px;
    }
  }
}
</style>
