<template>
  <div :class="fieldClassName" :style="fieldStyle">
    <span v-if="label" class="app-tree-select__label">{{ label }}</span>
    <el-tree-select
      :class="selectClassName"
      :model-value="modelValue"
      :data="filteredData"
      :props="treeProps"
      :node-key="nodeKey"
      :multiple="multiple"
      :show-checkbox="multiple"
      :placeholder="placeholder"
      :disabled="disabled"
      :empty-text="emptyText"
      :popper-class="resolvedPopperClass"
      :offset="0"
      :indent="TREE_INDENT"
      default-expand-all
      check-strictly
      @update:model-value="handleUpdate"
      @node-click="handleNodeClick"
      @visible-change="handleVisibleChange"
    >
      <!-- 다중 선택 태그는 직접 그린다. 폭을 넘기면 잘리는 대신 +N으로 접고, +N을 누르면 전체 목록을 보여준다. -->
      <template v-if="multiple" #tag>
        <div ref="containerRef" class="app-tree-select__tags">
          <el-tag
            v-for="node in visibleTags"
            :key="`${node.value}`"
            closable
            disable-transitions
            @close="handleRemoveTag(node.value, $event)"
          >
            {{ node.label }}
          </el-tag>

          <AppPopover
            v-if="hiddenTagCount > 0"
            :disabled="dropdownVisible"
            placement="bottom-start"
            trigger="click"
            popper-class="app-tree-select__tags-popper"
          >
            <div class="app-tree-select__tag-list">
              <Typography
                v-for="node in selectedNodes"
                :key="`${node.value}`"
                class="app-tree-select__tag-list-item"
                variant="label-lg-m"
              >
                {{ node.label }}
              </Typography>
            </div>

            <template #reference>
              <button
                class="app-tree-select__more"
                type="button"
                :aria-label="`선택 항목 ${selectedNodes.length}개 보기`"
                @click.stop
              >
                <Typography variant="label-md-m" line-height="16px">
                  +{{ hiddenTagCount }}
                </Typography>
                <Icon name="more_horiz" :size="16" color="var(--color-neutral-gray-700)" />
              </button>
            </template>
          </AppPopover>

          <!-- 측정용 숨김 영역: 태그 자연 너비를 재서 몇 개까지 노출할지 계산한다. -->
          <div
            ref="measureRef"
            class="app-tree-select__tags-measure"
            aria-hidden="true"
            role="presentation"
          >
            <el-tag
              v-for="node in selectedNodes"
              :key="`${node.value}`"
              closable
              disable-transitions
            >
              {{ node.label }}
            </el-tag>
          </div>
        </div>
      </template>

      <template #header>
        <div v-if="searchable" class="app-tree-select__search" @click.stop>
          <Icon name="search" :size="18" color="var(--color-neutral-gray-500)" />
          <input
            v-model="searchKeyword"
            class="app-tree-select__search-input"
            type="text"
            placeholder="검색"
            @click.stop
            @keydown.stop
          />
        </div>
      </template>
      <template #default="{ data: node, node: treeNode }">
        <span class="app-tree-select__node-label">{{ getNodeLabel(node) }}</span>
        <!-- 체크 상태는 el-tree가 관리하고(행 클릭으로 토글), 여기서는 표시만 한다. -->
        <AppCheckbox
          v-if="multiple && (!leafOnly || treeNode.isLeaf)"
          class="app-tree-select__node-checkbox"
          :model-value="treeNode.checked"
        />
      </template>
    </el-tree-select>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import AppCheckbox from './AppCheckbox.vue'
import AppPopover from './AppPopover.vue'
import Icon from './Icon.vue'
import Typography from './Typography.vue'
import { useTagOverflow } from './useTagOverflow'

// 레벨당 들여쓰기(px). 스타일의 $tree-indent(세로 가이드선 위치)와 같은 값이어야 한다.
const TREE_INDENT = 16

type AppTreeSelectNodeKey = string | number
type AppTreeSelectNodeValue = string | number | boolean | null | undefined | AppTreeSelectNode[]
type AppTreeSelectModelValue = AppTreeSelectNodeKey | AppTreeSelectNodeKey[]

export interface AppTreeSelectNode {
  [key: string]: AppTreeSelectNodeValue
}

const props = withDefaults(
  defineProps<{
    modelValue?: AppTreeSelectModelValue
    data: AppTreeSelectNode[]
    nodeKey?: string
    labelKey?: string
    childrenKey?: string
    label?: string
    placeholder?: string
    emptyText?: string
    width?: number | string
    fullWidth?: boolean
    searchable?: boolean
    leafOnly?: boolean
    multiple?: boolean
    // 태그와 +N 목록에 부모 라벨을 앞에 붙인다. (트리 행은 계층으로 구분되지만 태그는 단독으로 읽힌다)
    tagWithParent?: boolean
    disabled?: boolean
    popperClass?: string
  }>(),
  {
    modelValue: undefined,
    nodeKey: 'id',
    labelKey: 'label',
    childrenKey: 'children',
    label: undefined,
    placeholder: '선택',
    emptyText: '데이터가 없습니다.',
    width: undefined,
    fullWidth: false,
    searchable: true,
    leafOnly: false,
    multiple: false,
    disabled: false,
    popperClass: '',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: AppTreeSelectModelValue | undefined]
  select: [node: AppTreeSelectNode]
}>()

const searchKeyword = ref('')
// 드롭다운이 열려 있으면 +N 팝오버는 띄우지 않는다(둘이 겹친다).
const dropdownVisible = ref(false)

const fieldClassName = computed(() => [
  'app-tree-select-field',
  {
    'app-tree-select-field--full-width': props.fullWidth,
    'app-tree-select-field--disabled': props.disabled,
  },
])

const selectClassName = computed(() => [
  'app-tree-select',
  {
    'app-tree-select--full-width': props.fullWidth,
    'app-tree-select--multiple': props.multiple,
  },
])

const fieldStyle = computed(() => {
  if (props.fullWidth || props.width === undefined) {
    return undefined
  }

  return {
    width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  }
})

const resolvedPopperClass = computed(() =>
  [
    'app-tree-select__popper',
    props.multiple ? 'app-tree-select__popper--multiple' : '',
    props.leafOnly ? 'app-tree-select__popper--leaf-only' : '',
    props.popperClass,
  ]
    .filter(Boolean)
    .join(' '),
)

// leafOnly면 자식 있는 노드를 disabled로 표시해 선택 불가, 펼침은 chevron으로만.
const treeProps = computed(() => ({
  value: props.nodeKey,
  label: props.labelKey,
  children: props.childrenKey,
  disabled: props.leafOnly ? (data: AppTreeSelectNode) => hasChildren(data) : undefined,
}))

// 검색어 필터: 매칭 노드 + 조상 경로 유지.
const filteredData = computed(() => {
  const keyword = searchKeyword.value.trim().toLowerCase()
  if (!keyword) return props.data

  return filterTree(props.data, keyword)
})

// 선택값(노드 키)으로 태그 라벨을 찾기 위한 맵. 검색 필터가 아니라 원본 데이터 기준.
const tagLabelMap = computed(() => {
  const labels = new Map<AppTreeSelectNodeKey, string>()

  function collect(nodes: AppTreeSelectNode[], parentLabel: string): void {
    for (const node of nodes) {
      const key = node[props.nodeKey]
      const label = getNodeLabel(node)

      if (typeof key === 'string' || typeof key === 'number') {
        labels.set(key, parentLabel ? `${parentLabel} - ${label}` : label)
      }

      collect(getChildren(node), props.tagWithParent ? label : '')
    }
  }

  collect(props.data, '')

  return labels
})

const selectedNodes = computed(() => {
  if (!props.multiple || !Array.isArray(props.modelValue)) {
    return []
  }

  return props.modelValue.map((value) => ({
    value,
    label: tagLabelMap.value.get(value) ?? String(value),
  }))
})

const { containerRef, measureRef, visibleCount } = useTagOverflow(() =>
  selectedNodes.value.map((node) => node.label),
)

const visibleTags = computed(() => selectedNodes.value.slice(0, visibleCount.value))
const hiddenTagCount = computed(() => selectedNodes.value.length - visibleTags.value.length)

function filterTree(nodes: AppTreeSelectNode[], keyword: string): AppTreeSelectNode[] {
  return nodes.reduce<AppTreeSelectNode[]>((acc, node) => {
    const children = getChildren(node)
    const filteredChildren = children.length ? filterTree(children, keyword) : []
    const matchesSelf = getNodeLabel(node).toLowerCase().includes(keyword)

    if (matchesSelf || filteredChildren.length > 0) {
      acc.push({ ...node, [props.childrenKey]: filteredChildren })
    }

    return acc
  }, [])
}

function getChildren(node: AppTreeSelectNode): AppTreeSelectNode[] {
  const children = node[props.childrenKey]

  return Array.isArray(children) ? children : []
}

function getNodeLabel(node: AppTreeSelectNode): string {
  const label = node[props.labelKey]

  return typeof label === 'string' || typeof label === 'number' ? String(label) : ''
}

function hasChildren(node: AppTreeSelectNode): boolean {
  return getChildren(node).length > 0
}

function handleUpdate(value: AppTreeSelectModelValue | undefined): void {
  emit('update:modelValue', value)
}

// 태그 X 클릭. 트리거 클릭으로 전파되면 드롭다운이 함께 열리므로 막는다.
function handleRemoveTag(value: AppTreeSelectNodeKey, event: MouseEvent): void {
  event.stopPropagation()
  emit(
    'update:modelValue',
    selectedNodes.value.filter((node) => node.value !== value).map((node) => node.value),
  )
}

function handleNodeClick(node: AppTreeSelectNode): void {
  // leafOnly에서 비-leaf는 disabled라 update가 안 일어남 → select 이벤트도 막는다.
  if (props.leafOnly && hasChildren(node)) {
    return
  }

  emit('select', node)
}

function handleVisibleChange(visible: boolean): void {
  dropdownVisible.value = visible

  if (!visible) {
    searchKeyword.value = ''
  }
}
</script>

<style scoped lang="scss">
.app-tree-select-field {
  position: relative;
  display: inline-flex;
  min-width: 0;
}

.app-tree-select-field--full-width {
  width: 100%;
}

// AppSelect와 동일한 플로팅 라벨 (테두리 위에 겹쳐 표시)
.app-tree-select__label {
  position: absolute;
  top: 0;
  left: 8px;
  z-index: 1;
  padding: 0 2px;
  transform: translateY(-50%);
  background-color: var(--color-neutral-white);
  border-radius: 4px;
  color: var(--color-neutral-gray-600);
  pointer-events: none;
  white-space: nowrap;
  line-height: 1;
  @include typography('body-xs-r');
}

.app-tree-select-field--disabled .app-tree-select__label {
  color: var(--color-neutral-gray-300);
}

.app-tree-select {
  width: 280px;

  :deep(.el-select__wrapper) {
    height: 28px;
    min-height: 28px;
    padding: 0 8px;
    background: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
    box-shadow: none;
    transition: border-color 0.18s ease;
  }

  :deep(.el-select__selected-item),
  :deep(.el-select__placeholder),
  :deep(.el-select__placeholder span) {
    @include typography('label-md-m');
  }

  :deep(.el-select__selected-item) {
    color: var(--color-neutral-gray-700);
    -webkit-text-fill-color: var(--color-neutral-gray-700);
  }

  :deep(.el-select__placeholder.is-transparent),
  :deep(.el-select__placeholder.is-transparent span) {
    color: var(--color-neutral-gray-500);
    -webkit-text-fill-color: var(--color-neutral-gray-500);
  }

  :deep(.el-select__caret),
  :deep(.el-select__clear),
  :deep(.el-select__icon) {
    color: var(--color-neutral-gray-700);
  }

  :deep(.el-select__wrapper.is-focused),
  :deep(.el-tooltip__trigger:focus-visible) {
    border-color: var(--color-primary-500);
    box-shadow: none;
  }

  :deep(.el-select__wrapper.is-disabled) {
    background: var(--color-neutral-white);
    border-color: var(--color-neutral-gray-300);
    cursor: not-allowed;
  }
}

.app-tree-select--full-width {
  width: 100%;
}

// 다중 선택 트리거. 선택값이 태그로 쌓이므로 AppSelect의 multiple 규격을 그대로 따른다.
.app-tree-select--multiple {
  width: 100%;

  :deep(.el-select__wrapper) {
    height: 32px;
    min-height: 32px;
    min-width: 0;
    padding: 6px 8px;
    overflow: hidden;
  }

  :deep(.el-select__selection) {
    flex: 1 1 auto;
    align-items: center;
    flex-wrap: nowrap;
    gap: 6px;
    width: auto;
    max-width: 100%;
    min-width: 0;
    height: 18px;
    overflow: hidden;
  }

  // Element Plus 기본값이 margin-left: -8px 라 태그가 좌측 테두리에 붙는다. AppSelect와 동일하게 리셋.
  :deep(.el-select__selection.is-near) {
    margin-left: 0;
    padding-right: 6px;
    max-width: calc(100% - 30px);
  }

  :deep(.el-select__selected-item) {
    flex: 0 0 auto;
    max-width: 100%;
    min-width: 0;
    margin: 0;
  }

  // 태그 영역. 트리거 폭을 넘는 태그는 +N으로 접는다.
  .app-tree-select__tags {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 6px;
    min-width: 0;
    overflow: hidden;
  }

  // 태그 너비 계산용. 화면에는 보이지 않지만 자연 너비를 유지해야 한다.
  .app-tree-select__tags-measure {
    position: absolute;
    inset: 0 auto auto 0;
    display: flex;
    gap: 6px;
    height: 0;
    overflow: hidden;
    pointer-events: none;
    visibility: hidden;

    :deep(.el-tag) {
      flex: 0 0 auto;
    }
  }

  .app-tree-select__more {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
    height: 18px;
    padding: 0 6px;
    background-color: var(--color-neutral-gray-200);
    border: 0;
    border-radius: 2px;
    color: var(--color-neutral-gray-700);
    cursor: pointer;
  }

  :deep(.el-tag) {
    height: 18px;
    min-width: 0;
    flex: 0 1 auto;
    padding: 0 6px;
    background-color: var(--color-neutral-gray-200);
    border: 0;
    border-radius: 2px;
    color: var(--color-neutral-gray-700);
  }

  :deep(.el-tag .el-tag__content) {
    display: inline-flex;
    align-items: center;
    min-width: 0;
    overflow: hidden;
    color: var(--color-neutral-gray-700);
    text-overflow: ellipsis;
    white-space: nowrap;
    @include typography('label-md-m');

    line-height: 16px;
  }

  :deep(.el-tag .el-tag__close) {
    width: 8px;
    height: 8px;
    margin-left: 4px;
    color: var(--color-neutral-gray-700);
    font-size: 8px;
  }

  :deep(.el-tag .el-tag__close .el-icon) {
    width: 8px;
    height: 8px;
  }

  :deep(.el-tag .el-tag__close:hover) {
    background-color: transparent;
    color: var(--color-neutral-black);
  }

  // 태그가 넘칠 때 화살표 뒤로 흘러 들어가지 않게 흰 배경으로 덮는다.
  :deep(.el-select__suffix) {
    position: relative;
    z-index: 1;
    flex: 0 0 auto;
    margin-left: 6px;
    background-color: var(--color-neutral-white);
  }
}

// +N 팝오버: 선택된 항목 전체를 목록으로 보여준다.
.app-tree-select__tag-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.app-tree-select__tag-list-item {
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 8px;
  white-space: nowrap;
}

:global(.app-popover.app-tree-select__tags-popper.el-popover) {
  padding: 4px;
}

:global(.app-popover.app-tree-select__tags-popper.el-popper),
:global(.app-popover.app-tree-select__tags-popper.el-popper.is-light) {
  max-width: min(480px, calc(100vw - 32px));
}

.app-tree-select__search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  min-height: 34px;
  padding: 8px;
  border-bottom: 1px solid var(--color-border);
}

.app-tree-select__search-input {
  flex: 1;
  min-width: 0;
  padding: 0;
  color: var(--color-neutral-black);
  background: transparent;
  border: 0;
  outline: none;
  @include typography('label-md-m');

  &::placeholder {
    color: var(--color-neutral-gray-500);
    -webkit-text-fill-color: var(--color-neutral-gray-500);
  }
}

.app-tree-select__node-label {
  overflow: hidden;
  color: var(--color-neutral-black);
  text-overflow: ellipsis;
  white-space: nowrap;
  @include typography('label-md-r');

  line-height: 16px;
}

// el-tree-select가 노드 슬롯을 한 번 더 감싸서 flex 정렬로는 오른쪽까지 밀리지 않는다.
// 행(.el-tree-node__content) 기준으로 오른쪽 끝에 고정하고 세로 가운데를 맞춘다.
// 토글은 행 클릭이 담당하므로 체크박스 자체는 클릭을 받지 않는다.
.app-tree-select__node-checkbox {
  position: absolute;
  top: 50%;
  right: 8px;
  transform: translateY(-50%);
  pointer-events: none;
}

:global(.app-tree-select__popper.el-popper),
:global(.app-tree-select__popper.el-popper.is-light) {
  background: var(--color-neutral-white);
  border: 0;
  border-radius: 8px;
  box-shadow: 0 0 6px 0 rgb(0 0 0 / 15%);
  overflow: hidden;
}

:global(.app-tree-select__popper.el-popper.is-light .el-popper__arrow::before) {
  border-color: var(--color-border);
  background: var(--color-neutral-white);
}

:global(.app-tree-select__popper .el-select-dropdown) {
  background: transparent;
  border-radius: 12px;
}

:global(.app-tree-select__popper .el-select-dropdown__header) {
  padding: 0;
  border-bottom: 0;
}

:global(.app-tree-select__popper .el-select-dropdown__wrap) {
  max-height: 360px;
}

:global(.app-tree-select__popper .el-select-dropdown__list) {
  padding: 0;
}

:global(.app-tree-select__popper .el-tree) {
  padding: 4px;
  background: transparent;
}

:global(.app-tree-select__popper .el-tree-node__content) {
  height: 28px;
  min-height: 28px;
  gap: 10px;
  padding: 6px 8px;
  background-color: transparent;
  border-radius: 6px;
}

:global(.app-tree-select__popper .el-tree-node__expand-icon) {
  width: 16px;
  height: 16px;
  padding: 0;
  margin-right: 0;
  color: var(--color-neutral-gray-700);
  font-family: 'Material Symbols Outlined';
  font-size: 16px;
  font-style: normal;
  font-weight: 400;
  font-feature-settings: 'liga';
  font-variation-settings:
    'FILL' 0,
    'wght' 400,
    'GRAD' 0,
    'opsz' 24;
  line-height: 1;
  transform: rotate(-90deg);
}

:global(.app-tree-select__popper .el-tree-node__expand-icon::before) {
  content: 'keyboard_arrow_down';
}

:global(.app-tree-select__popper .el-tree-node__expand-icon.expanded) {
  transform: rotate(0deg);
}

:global(.app-tree-select__popper .el-tree-node__expand-icon svg) {
  display: none;
}

:global(.app-tree-select__popper .el-tree-node__expand-icon.is-leaf) {
  width: 0;
  height: 16px;
  visibility: hidden;
}

:global(.app-tree-select__popper .el-tree-node__label) {
  color: var(--color-neutral-black);
  @include typography('label-md-r');

  line-height: 16px;
}

:global(.app-tree-select__popper .el-tree-node.is-disabled > .el-tree-node__content),
:global(
  .app-tree-select__popper .el-tree-node.is-disabled > .el-tree-node__content .el-tree-node__label
),
:global(
  .app-tree-select__popper
    .el-tree-node.is-disabled
    > .el-tree-node__content
    .app-tree-select__node-label
) {
  color: var(--color-neutral-black);
  cursor: pointer;
}

/* hover / 선택 배경은 행 전체가 아니라 들여쓰기 안쪽(라벨~체크박스 영역)에만 깔린다.
   el-tree-select가 그 영역을 .el-select-dropdown__item으로 감싸므로 배경을 거기에 준다.
   (Element Plus가 background: none !important 를 걸어둬서 !important 가 필요하다) */
:global(.app-tree-select__popper .el-tree-node__content:hover) {
  background-color: transparent;
}

:global(.app-tree-select__popper .el-select-dropdown__item) {
  border-radius: 4px;
}

:global(.app-tree-select__popper .el-tree-node__content:hover .el-select-dropdown__item) {
  background-color: var(--color-neutral-gray-150) !important;
}

/* 선택된 행 강조.
   단일 선택은 is-current, 다중 선택은 is-checked 로만 판단한다.
   (다중 선택에서 is-current 를 같이 보면 체크를 풀어도 마지막 클릭 행의 색이 남는다) */
$single-selected: '.app-tree-select__popper:not(.app-tree-select__popper--multiple) .el-tree-node.is-current > .el-tree-node__content';
$multi-selected: '.app-tree-select__popper--multiple .el-tree-node.is-checked > .el-tree-node__content';

:global(#{$single-selected} .el-select-dropdown__item),
:global(#{$multi-selected} .el-select-dropdown__item) {
  background-color: var(--color-primary-100) !important;
}

:global(#{$single-selected} .app-tree-select__node-label),
:global(#{$multi-selected} .app-tree-select__node-label) {
  color: var(--color-neutral-gray-900);
  @include typography('label-md-m');
}

/* leafOnly 트리에서만: 접기 아이콘이 있는 행은 선택 대상이 아니므로 hover/선택 효과를 주지 않는다.
   (branch 도 선택하는 트리에서는 하이라이트가 필요하므로 전역으로 걸지 않는다) */
:global(
  .app-tree-select__popper--leaf-only
    .el-tree-node__content:has(> .el-tree-node__expand-icon:not(.is-leaf))
    .el-select-dropdown__item
) {
  background-color: transparent !important;
}

/* 접기 아이콘 아래로 하위 행들을 잇는 세로 가이드선.
   팝오버는 body 로 teleport 되어 필드의 CSS 변수가 닿지 않으므로 값을 여기서 따로 둔다.
   스크립트의 TREE_INDENT(el-tree :indent)와 반드시 같은 값이어야 선이 아이콘 중앙에 온다. */
$tree-indent: 16px;
$tree-child-chain: '.app-tree-select__popper .el-tree';
$has-leaf: ':has(> .el-tree-node > .el-tree-node__content > .el-tree-node__expand-icon.is-leaf)';
$has-branch: ':not(:has(> .el-tree-node > .el-tree-node__content > .el-tree-node__expand-icon:not(.is-leaf)))';
$leaf-group: '#{$has-leaf}#{$has-branch}';

@for $depth from 1 through 6 {
  $tree-child-chain: '#{$tree-child-chain} > .el-tree-node > .el-tree-node__children';

  :global(#{$tree-child-chain}#{$leaf-group}) {
    position: relative;
  }

  :global(#{$tree-child-chain}#{$leaf-group}::before) {
    position: absolute;
    top: 0;
    bottom: 0;
    left: $depth * $tree-indent;
    width: 1px;
    background-color: var(--color-border);
    content: '';
  }
}

/* ---- 다중 선택 전용 ---- */
/* 트리 모양은 단일 선택과 완전히 동일하고, 체크박스 표시에 필요한 것만 얹는다. */

/* el-tree 기본 체크박스는 감춘다. 체크 동작만 쓰고 표시는 AppCheckbox가 한다. */
:global(.app-tree-select__popper--multiple .el-tree-node__content > .el-checkbox) {
  display: none;
}

/* el-select가 선택 항목에 붙이는 체크 마커(::after). 체크박스와 중복이라 숨긴다. */
:global(.app-tree-select__popper--multiple .el-select-dropdown__item.selected::after),
:global(.app-tree-select__popper--multiple .el-select-dropdown__item.is-selected::after) {
  display: none;
}

:global(.app-tree-select__popper--multiple .el-select-dropdown__item.selected),
:global(.app-tree-select__popper--multiple .el-select-dropdown__item.is-selected) {
  color: inherit;
  font-weight: inherit;
}
</style>
