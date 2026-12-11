<template>
  <DashboardBoardFrame
    class="drawing-board-section"
    :class="{ 'drawing-board-section--expanded': expanded }"
    :title="groupTitle"
    :header-subtitle="drawingHeaderInfo.floorTitle"
    :header-subtitle-index="drawingHeaderInfo.floorIndex"
    :header-subtitle-total="drawingHeaderInfo.floorCount"
    :expanded="expanded"
    @update:expanded="emit('update:expanded', $event)"
  >
    <div class="drawing-board-section__body">
      <!-- 메인라인 노드 id -->
      <DrawingPanel
        :node-id="nodeId"
        :title="groupTitle"
        :show-toolbar="false"
        :active-link-id="activeLinkId"
        @update:header-info="drawingHeaderInfo = $event"
        @select-item="goToSubline"
      />
    </div>
  </DashboardBoardFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { useRouteNodeId } from '@/composables/useRouteNodeId'
import DashboardBoardFrame from '@/features/dashboard/components/DashboardBoardFrame.vue'
import DrawingPanel from '@/features/dashboard/components/drawing/DrawingPanel.vue'
import { useMapNodeTreeStore } from '@/stores/mapNodeTree'
import { useMenuStore } from '@/stores/menu'

interface DrawingHeaderInfo {
  floorTitle: string
  floorIndex: number
  floorCount: number
}

const props = withDefaults(
  defineProps<{
    expanded?: boolean
    nodeId?: number
    activeLinkId?: number
  }>(),
  {
    expanded: false,
    nodeId: undefined,
    activeLinkId: undefined,
  },
)

const emit = defineEmits<{
  (event: 'update:expanded', value: boolean): void
}>()

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const menuStore = useMenuStore()
const mapNodeTreeStore = useMapNodeTreeStore()
const drawingHeaderInfo = ref<DrawingHeaderInfo>({
  floorTitle: '',
  floorIndex: 0,
  floorCount: 0,
})

const routeNodeId = useRouteNodeId('MAINLINE')
const currentNodeId = computed(() => props.nodeId ?? routeNodeId.value)

const groupTitle = computed(() => {
  const activeMenuItem = menuStore.getActiveMenuItem(route.path)
  if (activeMenuItem) return t(activeMenuItem.i18nCode)

  if (currentNodeId.value === undefined) return ''

  const menuItem = menuStore.getMenuChainByNodeId(currentNodeId.value).at(-1)
  if (menuItem) return t(menuItem.i18nCode)

  return mapNodeTreeStore.getMapNodeChain(currentNodeId.value).at(-1)?.name ?? ''
})

// 도면 마커(서브라인) 클릭 → 해당 서브라인 대시보드로 이동. 라우트는 code 로 받는다.
function goToSubline(nodeId: number): void {
  const nodeCode = mapNodeTreeStore.getNodeCodeById(nodeId)
  if (!nodeCode) {
    return
  }
  router.push({ name: 'subline', params: { nodeCode } })
}

onMounted(async () => {
  await Promise.all([menuStore.loadMenuTree(), mapNodeTreeStore.loadMapNodeTree()])
})
</script>

<style scoped lang="scss">
.drawing-board-section {
  &--expanded {
    height: 100%;
    min-height: 0;
  }

  &__body {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    background-color: var(--color-neutral-gray-100);
    overflow: hidden;

    :deep(.drawing-panel) {
      flex: 1 1 auto;
      width: 100%;
      min-height: 0;
    }
  }
}
</style>
