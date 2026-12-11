<template>
  <el-dropdown
    v-bind="$attrs"
    class="app-dropdown"
    :hide-on-click="hideOnClick"
    :placement="placement"
    :popper-class="resolvedPopperClass"
    :teleported="teleported"
    :trigger="trigger"
    :visible="resolvedVisible"
    @command="handleCommand"
    @visible-change="handleVisibleChange"
  >
    <slot />

    <template #dropdown>
      <div class="app-dropdown__panel" :style="panelStyle">
        <slot v-if="hasCustomDropdownSlot" name="dropdown" />

        <template v-else>
          <div class="app-dropdown__menu" role="menu">
            <AppDropdownItem
              v-for="item in items"
              :key="`${item.command}`"
              class="app-dropdown__item"
              :disabled="item.disabled"
              :highlighted="item.highlighted"
              role="menuitem"
              @click="handleItemClick(item)"
            >
              {{ item.label }}
            </AppDropdownItem>
          </div>
        </template>
      </div>
    </template>
  </el-dropdown>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from 'vue'

import AppDropdownItem from './AppDropdownItem.vue'

defineOptions({
  inheritAttrs: false,
})

type AppDropdownTrigger = 'click' | 'hover' | 'contextmenu'
type AppDropdownPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end'

type AppDropdownCommand = string | number

interface AppDropdownItem {
  label: string
  command: AppDropdownCommand
  disabled?: boolean
  divided?: boolean
  highlighted?: boolean
}

interface AppDropdownProps {
  items?: AppDropdownItem[]
  visible?: boolean
  trigger?: AppDropdownTrigger
  placement?: AppDropdownPlacement
  hideOnClick?: boolean
  teleported?: boolean
  width?: number | string
  popperClass?: string
}

const props = withDefaults(defineProps<AppDropdownProps>(), {
  items: () => [],
  visible: undefined,
  trigger: 'click',
  placement: 'bottom-end',
  hideOnClick: true,
  teleported: true,
  width: undefined,
  popperClass: '',
})

const emit = defineEmits<{
  command: [value: AppDropdownCommand]
  'update:visible': [value: boolean]
  'visible-change': [value: boolean]
}>()

const slots = useSlots()
const internalVisible = ref(false)

const hasCustomDropdownSlot = computed(() => Boolean(slots.dropdown))

const resolvedVisible = computed(() =>
  typeof props.visible === 'boolean' ? props.visible : internalVisible.value,
)

const resolvedPopperClass = computed(() =>
  ['app-dropdown__popper', props.popperClass].filter(Boolean).join(' '),
)

const panelStyle = computed(() => {
  if (props.width === undefined) {
    return undefined
  }

  return {
    width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  }
})

function setVisible(nextVisible: boolean): void {
  if (props.visible === undefined) {
    internalVisible.value = nextVisible
  }

  emit('update:visible', nextVisible)
  emit('visible-change', nextVisible)
}

function handleCommand(command: AppDropdownCommand): void {
  emit('command', command)
}

function handleItemClick(item: AppDropdownItem): void {
  if (item.disabled) {
    return
  }

  handleCommand(item.command)

  if (props.hideOnClick) {
    setVisible(false)
  }
}

function handleVisibleChange(nextVisible: boolean): void {
  setVisible(nextVisible)
}
</script>

<style scoped lang="scss">
:global(.app-dropdown__popper .el-popper__arrow) {
  display: none;
}

:global(.app-dropdown__popper.el-popper),
:global(.app-dropdown__popper.el-popper.is-light) {
  --el-dropdown-menuItem-hover-color: var(--color-neutral-gray-800);
  --el-dropdown-menuItem-hover-fill: var(--color-neutral-gray-150);
  background: var(--color-neutral-white);
  border: none;
  border-radius: 8px;
  box-shadow: 0 0 6px 0 rgb(0 0 0 / 15%);
}

.app-dropdown__menu {
  display: flex;
  flex-direction: column;
  row-gap: 4px;
  padding: 8px;
  border-radius: 8px;
}

.app-dropdown__item {
  width: 100%;
}
</style>
