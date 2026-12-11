<template>
  <DashboardBoardFrame
    class="group-status-board-section"
    :expanded="expanded"
    @update:expanded="emit('update:expanded', $event)"
  >
    <div class="group-status-board-section__body">
      <GroupStatusPanel
        v-for="(item, index) in groupNodeItems"
        :key="item.nodeId ?? item.nodeCode ?? index"
        :data="item"
        :title="getPanelTitle(item)"
        :route-to="getDashboardGroupDrawingRoute(item)"
      />
    </div>
  </DashboardBoardFrame>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RouteLocationRaw } from 'vue-router'

import type { DashboardOverviewResponse } from '@/apis/dashboard/dashboardApi'
import DashboardBoardFrame from '@/features/_deprecated/dashboard/DashboardBoardFrame.vue'
import GroupStatusPanel from '@/features/_deprecated/dashboard/home/components/GroupStatusPanel.vue'
import { useMenuStore } from '@/stores/menu'

withDefaults(
  defineProps<{
    expanded?: boolean
    groupNodeItems?: DashboardOverviewResponse[]
  }>(),
  {
    expanded: false,
    groupNodeItems: () => [],
  },
)

const emit = defineEmits<{
  (event: 'update:expanded', value: boolean): void
}>()

const { t } = useI18n()
const menuStore = useMenuStore()

function getPanelTitle(item: DashboardOverviewResponse): string {
  if (item.menuCode) {
    const menuItem = menuStore.getMenuChainByCode(item.menuCode).at(-1)
    if (menuItem) return t(menuItem.i18nCode)
  }
  return item.nodeName ?? item.nodeCode ?? ''
}

function getDashboardGroupDrawingRoute(
  item: DashboardOverviewResponse,
): RouteLocationRaw | undefined {
  if (item.nodeId === undefined) return undefined

  return {
    name: 'group-drawing',
    params: { nodeId: item.nodeId },
  }
}

onMounted(async () => {
  await menuStore.loadMenuTree()
})
</script>

<style scoped lang="scss">
.group-status-board-section {
  &__body {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-auto-rows: max-content;
    align-items: start;
    align-content: start;
    gap: 16px;
    flex: 1 1 auto;
    min-height: 0;
    padding: 12px 16px 16px;
    background-color: var(--color-neutral-gray-100);
    overflow: auto;
  }
}
</style>
