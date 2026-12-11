<template>
  <DashboardBoardFrame
    class="group-drawing-board-section"
    :class="{ 'group-drawing-board-section--expanded': expanded }"
    :expanded="expanded"
    header-right-width="360px"
    @update:expanded="emit('update:expanded', $event)"
  >
    <template #header-right>
      <div class="group-drawing-board-section__equipment-list-header">
        <Typography variant="body-md-b" color="var(--color-neutral-gray-900)">
          설비 목록
        </Typography>
      </div>
    </template>

    <div class="group-drawing-board-section__body">
      <DrawingPanel :node-id="nodeId" :title="groupTitle" />
      <EquipmentListPanel :node-id="nodeId" />
    </div>
  </DashboardBoardFrame>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import { Typography } from '@/components/app'
import DashboardBoardFrame from '@/features/_deprecated/dashboard/DashboardBoardFrame.vue'
import { useMenuStore } from '@/stores/menu'

import DrawingPanel from './drawing/DrawingPanel.vue'
import EquipmentListPanel from './equipment/EquipmentListPanel.vue'

withDefaults(
  defineProps<{
    expanded?: boolean
    nodeId?: number
  }>(),
  {
    expanded: false,
    nodeId: undefined,
  },
)

const emit = defineEmits<{
  (event: 'update:expanded', value: boolean): void
}>()

const route = useRoute()
const { t } = useI18n()
const menuStore = useMenuStore()

const groupTitle = computed(() => {
  const raw = route.params.nodeId
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return ''
  const nodeId = Number(value)
  if (!Number.isFinite(nodeId)) return ''
  const menuItem = menuStore.getMenuChainByNodeId(nodeId).at(-1)
  return menuItem ? t(menuItem.i18nCode) : ''
})
</script>

<style scoped lang="scss">
.group-drawing-board-section {
  &--expanded {
    height: 100%;
    min-height: 0;
  }

  &__equipment-list-header {
    display: flex;
    align-items: center;
    flex: 1 1 auto;
    min-width: 0;
  }

  &__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 360px;
    grid-template-rows: minmax(0, 1fr);
    flex: 1 1 auto;
    min-height: 0;
    background-color: var(--color-neutral-gray-100);
    overflow: hidden;
  }
}
</style>
