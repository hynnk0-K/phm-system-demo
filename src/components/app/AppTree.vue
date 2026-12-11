<script setup lang="ts">
import { computed } from 'vue'

type AppTreeNodeKey = string | number
type AppTreeNodeValue = string | number | boolean | null | undefined

export interface AppTreeNode {
  id?: AppTreeNodeKey
  label?: string
  children?: AppTreeNode[]
  disabled?: boolean
  isLeaf?: boolean
  [key: string]: AppTreeNodeValue | AppTreeNode[] | undefined
}

interface AppTreeProps {
  data: AppTreeNode[]
  nodeKey?: string // 고유 키 필드명
  labelKey?: string // 라벨 필드명
  childrenKey?: string // 트리 구조용 필드명, 기본 children
  disabledKey?: string // 비활성 필드명
  isLeafKey?: string // 리프 노드 여부 필드명
  defaultExpandedKeys?: AppTreeNodeKey[] // 기본 확장된 노드 키 배열
  currentNodeKey?: AppTreeNodeKey
  emptyText?: string // 빈 트리 표시 메시지
  indent?: number // 들여쓰기 depth
  accordion?: boolean // 아코디언 모드 활성화 여부
  expandOnClickNode?: boolean // 노드 클릭 시 확장 여부
  highlightCurrent?: boolean // 현재 선택된 노드 강조 여부
}

const props = withDefaults(defineProps<AppTreeProps>(), {
  nodeKey: 'id',
  labelKey: 'label',
  childrenKey: 'children',
  disabledKey: 'disabled',
  isLeafKey: 'isLeaf',
  defaultExpandedKeys: () => [],
  currentNodeKey: undefined,
  emptyText: '데이터가 없습니다.',
  indent: 20,
  accordion: false,
  expandOnClickNode: true,
  highlightCurrent: true,
})

const emit = defineEmits<{
  nodeClick: [data: AppTreeNode]
  currentChange: [data: AppTreeNode | undefined]
  nodeExpand: [data: AppTreeNode]
  nodeCollapse: [data: AppTreeNode]
}>()

const treeProps = computed(() => ({
  label: props.labelKey,
  children: props.childrenKey,
  disabled: props.disabledKey,
  isLeaf: props.isLeafKey,
}))

const resolveLabel = (data: AppTreeNode) => {
  const labelValue = data[props.labelKey]

  return typeof labelValue === 'string' ? labelValue : ''
}

const handleNodeClick = (data: AppTreeNode) => {
  emit('nodeClick', data)
}

const handleCurrentChange = (data: AppTreeNode | null) => {
  emit('currentChange', data ?? undefined)
}

const handleNodeExpand = (data: AppTreeNode) => {
  emit('nodeExpand', data)
}

const handleNodeCollapse = (data: AppTreeNode) => {
  emit('nodeCollapse', data)
}
</script>

<template>
  <el-tree
    :data="data"
    :accordion="accordion"
    :current-node-key="currentNodeKey"
    :default-expanded-keys="defaultExpandedKeys"
    :empty-text="emptyText"
    :expand-on-click-node="expandOnClickNode"
    :highlight-current="highlightCurrent"
    :indent="indent"
    :node-key="nodeKey"
    :props="treeProps"
    class="app-tree"
    @current-change="handleCurrentChange"
    @node-click="handleNodeClick"
    @node-collapse="handleNodeCollapse"
    @node-expand="handleNodeExpand"
  >
    <template #default="{ data: treeNodeData, node }">
      <slot name="default" :data="treeNodeData" :node="node">
        <span class="app-tree__label">{{ resolveLabel(treeNodeData) }}</span>
      </slot>
    </template>
  </el-tree>
</template>

<style scoped lang="scss">
.app-tree {
  --el-tree-node-hover-bg-color: var(--color-neutral-gray-150);
  --el-tree-current-node-bg-color: var(--color-primary-100);
  --el-tree-text-color: var(--color-neutral-gray-700);

  background-color: transparent;

  :deep(.el-tree-node__content) {
    min-height: 24px;
    border-radius: 8px;
  }

  :deep(.el-tree-node:focus > .el-tree-node__content) {
    background-color: var(--color-primary-100);
  }

  &__label {
    color: var(--color-neutral-gray-700);
    font-size: 12px;
    font-weight: 400;
    line-height: 1;
  }
}
</style>
