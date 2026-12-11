<template>
  <div :class="fieldClassName" :style="fieldStyle">
    <span v-if="label" class="app-select__label">{{ label }}</span>
    <el-select-v2
      v-if="virtualized"
      :class="selectClassName"
      :clearable="clearable"
      :disabled="disabled"
      :filterable="filterable"
      :item-height="32"
      :multiple="multiple"
      :model-value="modelValue"
      :offset="0"
      :options="options"
      :placeholder="placeholder"
      :popper-class="resolvedPopperClass"
      :style="selectStyle"
      :teleported="teleported"
      @update:model-value="handleUpdate"
      @visible-change="dropdownVisible = $event"
    >
      <template #default="{ item }">
        <AppDropdownItem
          :checkbox="multiple"
          :checked="isOptionSelected(item.value)"
          :highlighted="isOptionSelected(item.value)"
        >
          {{ item.label }}
        </AppDropdownItem>
      </template>
    </el-select-v2>
    <el-select
      v-else
      :class="selectClassName"
      :clearable="clearable"
      :disabled="disabled"
      :multiple="multiple"
      :model-value="modelValue"
      :offset="0"
      :placeholder="placeholder"
      :popper-class="resolvedPopperClass"
      :style="selectStyle"
      :teleported="teleported"
      @update:model-value="handleUpdate"
      @visible-change="dropdownVisible = $event"
    >
      <!-- 다중 선택 태그는 직접 그린다. 폭을 넘기면 잘리는 대신 +N으로 접고, +N을 누르면 전체 목록을 보여준다. -->
      <template v-if="multiple" #tag>
        <div ref="containerRef" class="app-select__tags">
          <el-tag
            v-for="option in visibleTags"
            :key="`${option.value}`"
            closable
            disable-transitions
            @close="handleRemoveTag(option.value, $event)"
          >
            {{ option.label }}
          </el-tag>

          <AppPopover
            v-if="hiddenTagCount > 0"
            :disabled="dropdownVisible"
            placement="bottom-start"
            trigger="click"
            popper-class="app-select__tags-popper"
          >
            <div class="app-select__tag-list">
              <Typography
                v-for="option in selectedOptions"
                :key="`${option.value}`"
                class="app-select__tag-list-item"
                variant="label-lg-m"
              >
                {{ option.label }}
              </Typography>
            </div>

            <template #reference>
              <button
                class="app-select__more"
                type="button"
                :aria-label="`선택 항목 ${selectedOptions.length}개 보기`"
                @click.stop
              >
                <Typography variant="label-md-m" line-height="16px"
                  >+{{ hiddenTagCount }}</Typography
                >
                <Icon name="more_horiz" :size="16" color="var(--color-neutral-gray-700)" />
              </button>
            </template>
          </AppPopover>

          <!-- 측정용 숨김 영역: 태그 자연 너비를 재서 몇 개까지 노출할지 계산한다. -->
          <div
            ref="measureRef"
            class="app-select__tags-measure"
            aria-hidden="true"
            role="presentation"
          >
            <el-tag
              v-for="option in selectedOptions"
              :key="`${option.value}`"
              closable
              disable-transitions
            >
              {{ option.label }}
            </el-tag>
          </div>
        </div>
      </template>

      <el-option
        v-for="option in options"
        :key="`${option.value}`"
        :label="option.label"
        :value="option.value"
      >
        <AppDropdownItem
          :checkbox="multiple"
          :checked="isOptionSelected(option.value)"
          :highlighted="isOptionSelected(option.value)"
        >
          {{ option.label }}
        </AppDropdownItem>
      </el-option>
    </el-select>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import AppDropdownItem from './AppDropdownItem.vue'
import AppPopover from './AppPopover.vue'
import Icon from './Icon.vue'
import Typography from './Typography.vue'
import { useTagOverflow } from './useTagOverflow'

type AppSelectSize = 'lg' | 'md' | 'sm'
type AppSelectValue = string | number
type AppSelectModelValue = AppSelectValue | AppSelectValue[]

interface AppSelectOptionItem {
  label: string
  value: AppSelectValue
}

interface AppSelectProps {
  modelValue?: AppSelectModelValue
  options?: AppSelectOptionItem[]
  label?: string
  size?: AppSelectSize
  placeholder?: string
  disabled?: boolean
  clearable?: boolean
  fullWidth?: boolean
  width?: number | string
  teleported?: boolean
  popperClass?: string
  error?: boolean
  multiple?: boolean
  virtualized?: boolean
  filterable?: boolean
}

const props = withDefaults(defineProps<AppSelectProps>(), {
  modelValue: undefined,
  options: () => [],
  label: undefined,
  size: 'md',
  placeholder: '',
  disabled: false,
  clearable: true,
  fullWidth: false,
  width: undefined,
  teleported: true,
  popperClass: '',
  error: false,
  multiple: false,
  virtualized: false,
  filterable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: AppSelectValue | undefined]
}>()

const fieldClassName = computed(() => [
  'app-select-field',
  {
    'app-select-field--full-width': props.fullWidth,
    'app-select-field--disabled': props.disabled,
    'app-select-field--with-label': Boolean(props.label),
  },
])

const selectClassName = computed(() => [
  'app-select',
  `app-select--${props.size}`,
  {
    'app-select--full-width': props.fullWidth,
    'app-select--error': props.error,
    'app-select--multiple': props.multiple,
    'app-select--with-label': Boolean(props.label),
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
const selectStyle = computed(() => {
  if (props.fullWidth || props.width !== undefined) {
    return {
      width: '100%',
    }
  }

  return undefined
})
const resolvedPopperClass = computed(() =>
  [
    'app-select__popper',
    props.virtualized ? 'app-select__popper--virtualized' : '',
    props.multiple ? 'app-select__popper--multiple' : '',
    props.popperClass,
  ]
    .filter(Boolean)
    .join(' '),
)

// 드롭다운이 열려 있으면 +N 팝오버는 띄우지 않는다(둘이 겹친다).
const dropdownVisible = ref(false)

// 선택된 값 순서대로 옵션을 찾는다. 옵션 목록에 없는 값은 값 자체를 라벨로 쓴다.
const selectedOptions = computed<AppSelectOptionItem[]>(() => {
  if (!props.multiple || !Array.isArray(props.modelValue)) {
    return []
  }

  return props.modelValue.map(
    (value) =>
      props.options.find((option) => option.value === value) ?? { label: String(value), value },
  )
})

const { containerRef, measureRef, visibleCount } = useTagOverflow(() =>
  selectedOptions.value.map((option) => option.label),
)

const visibleTags = computed(() => selectedOptions.value.slice(0, visibleCount.value))
const hiddenTagCount = computed(() => selectedOptions.value.length - visibleTags.value.length)

function isOptionSelected(value: AppSelectValue): boolean {
  return Array.isArray(props.modelValue)
    ? props.modelValue.includes(value)
    : props.modelValue === value
}

function handleUpdate(value: AppSelectModelValue | undefined): void {
  if (!props.multiple && value == null) {
    // 단일 선택 해제는 '' 가 아니라 undefined로 emit한다. (emit 타입/소비자 clear 판정과 일치)
    emit('update:modelValue', undefined)
    return
  }
  emit('update:modelValue', value as AppSelectValue | undefined)
}

// 태그 X 클릭. 트리거 클릭으로 전파되면 드롭다운이 함께 열리므로 막는다.
function handleRemoveTag(value: AppSelectValue, event: MouseEvent): void {
  event.stopPropagation()
  handleUpdate(
    selectedOptions.value.filter((option) => option.value !== value).map((option) => option.value),
  )
}
</script>

<style scoped lang="scss">
.app-select-field {
  position: relative;
  display: inline-flex;
  min-width: 0;
}

.app-select-field--full-width {
  width: 100%;
}

.app-select-field--disabled {
  cursor: not-allowed;

  :deep(*) {
    cursor: not-allowed;
  }

  .app-select__label {
    color: var(--color-neutral-gray-500);
  }
}

.app-select-field--disabled.app-select-field--with-label {
  .app-select__label {
    background-color: var(--color-neutral-white);
    color: var(--color-neutral-gray-300);
  }
}

.app-select__label {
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

.app-select {
  width: 280px;
  min-width: 0;
  max-width: 100%;

  :deep(.el-select__wrapper) {
    padding: 8px;
    background: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 8px;
    box-shadow: none;
    transition: border-color 0.18s ease;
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

  :deep(.el-select__wrapper.is-disabled .el-select__selected-item),
  :deep(.el-select__wrapper.is-disabled .el-select__placeholder),
  :deep(.el-select__wrapper.is-disabled .el-select__placeholder span),
  :deep(.el-select__wrapper.is-disabled .el-select__caret),
  :deep(.el-select__wrapper.is-disabled .el-select__icon) {
    color: var(--color-neutral-gray-300);
    -webkit-text-fill-color: var(--color-neutral-gray-300);
    opacity: 1;
  }
}

.app-select--error {
  :deep(.el-select__wrapper) {
    border-color: var(--color-system-red-500);
  }

  :deep(.el-select__selected-item),
  :deep(.el-select__placeholder),
  :deep(.el-select__placeholder span),
  :deep(.el-select__caret),
  :deep(.el-select__icon) {
    color: var(--color-system-red-500);
    -webkit-text-fill-color: var(--color-system-red-500);
  }
}

.app-select--lg {
  width: 412px;

  :deep(.el-select__wrapper) {
    min-height: 60px;
    border-radius: 16px;
  }

  :deep(.el-select__selected-item),
  :deep(.el-select__placeholder),
  :deep(.el-select__placeholder span) {
    @include typography('label-lg-r');
  }
}

.app-select--md {
  :deep(.el-select__wrapper) {
    height: 32px;
    border-radius: 8px;
  }

  :deep(.el-select__selected-item),
  :deep(.el-select__placeholder),
  :deep(.el-select__placeholder span) {
    @include typography('label-md-m');
  }
}

.app-select--sm {
  :deep(.el-select__wrapper) {
    height: 28px;
    min-height: 28px;
    padding: 0 8px;
    border-radius: 8px;
  }

  :deep(.el-select__selected-item),
  :deep(.el-select__placeholder),
  :deep(.el-select__placeholder span) {
    @include typography('label-md-m');
  }
}

.app-select--multiple {
  :deep(.el-select__wrapper) {
    min-height: 32px;
    height: 32px;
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

  :deep(.el-select__selection.is-near) {
    margin-left: 0;
    padding-right: 6px;
    max-width: calc(100% - 30px);
  }

  :deep(.el-select__selection > .el-select__input-wrapper) {
    flex: 0 0 0;
    min-width: 0;
    width: 0;
    margin-left: 0;
  }

  :deep(.el-select__selected-item) {
    flex: 0 0 auto;
    max-width: 100%;
    min-width: 0;
    margin: 0;
  }

  // 태그 영역. 트리거 폭을 넘는 태그는 +N으로 접는다.
  .app-select__tags {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 6px;
    min-width: 0;
    overflow: hidden;
  }

  // 태그 너비 계산용. 화면에는 보이지 않지만 자연 너비를 유지해야 한다.
  .app-select__tags-measure {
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

  .app-select__more {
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

  :deep(.el-select__suffix) {
    position: relative;
    z-index: 1;
    flex: 0 0 auto;
    margin-left: 6px;
    background-color: var(--color-neutral-white);
  }
}

.app-select--multiple.app-select--with-label {
  :deep(.el-select__wrapper) {
    padding: 6px 8px;
  }
}

.app-select--with-label {
  :deep(.el-select__wrapper) {
    padding: 0 8px;
  }
}

.app-select--full-width {
  width: 100%;
}

// +N 팝오버: 선택된 항목 전체를 목록으로 보여준다.
.app-select__tag-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.app-select__tag-list-item {
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 8px;
  white-space: nowrap;
}

:global(.app-popover.app-select__tags-popper.el-popover) {
  padding: 4px;
}

:global(.app-popover.app-select__tags-popper.el-popper),
:global(.app-popover.app-select__tags-popper.el-popper.is-light) {
  max-width: min(480px, calc(100vw - 32px));
}

:global(.app-select__popper .el-popper__arrow) {
  display: none;
}

:global(.app-select__popper.el-popper),
:global(.app-select__popper.el-popper.is-light) {
  background: var(--color-neutral-white);
  border: none;
  border-radius: 8px;
  box-shadow: 0 0 6px 0 rgb(0 0 0 / 15%);
}

:global(.app-select__popper--multiple.el-popper),
:global(.app-select__popper--multiple.el-popper.is-light) {
  min-width: 220px;
  box-shadow: 0 0 5px 0 rgb(0 0 0 / 20%);
}

// 가상 셀렉트는 내부 목록의 폭을 트리거 기준으로 계산한다. 다중 선택 팝업의 공통
// 최소 폭(220px)을 그대로 적용하면 목록보다 팝업이 넓어져 스크롤바 오른쪽에 빈 영역이 생긴다.
:global(.app-select__popper--virtualized.el-popper),
:global(.app-select__popper--virtualized.el-popper.is-light) {
  min-width: 0;
}

:global(.app-select__popper .el-select-dropdown) {
  border-radius: 8px;
}

:global(.app-select__popper .el-select-dropdown__wrap) {
  max-height: 360px;
}

:global(.app-select__popper .el-select-dropdown__list) {
  display: flex;
  flex-direction: column;
  row-gap: 4px;
  padding: 4px;
  border-radius: 8px;
}

:global(.app-select__popper .el-select-dropdown__item) {
  display: block;
  height: 28px;
  min-height: 28px;
  padding: 0;
  background-color: transparent;
  border-radius: 8px;
  color: inherit;
  line-height: normal;
}

:global(.app-select__popper--multiple .el-select-dropdown__item.is-selected) {
  color: var(--color-neutral-black);
  font-weight: inherit;
}

:global(.app-select__popper--multiple .el-select-dropdown__item.is-selected::after) {
  display: none;
}

:global(
  .app-select__popper
    .el-select-dropdown__item:not(.is-disabled):hover
    .app-dropdown-item:not(.app-dropdown-item--highlighted)
),
:global(
  .app-select__popper
    .el-select-dropdown__item:not(.is-disabled):focus
    .app-dropdown-item:not(.app-dropdown-item--highlighted)
),
:global(
  .app-select__popper
    .el-select-dropdown__item.is-hovering:not(.is-disabled)
    .app-dropdown-item:not(.app-dropdown-item--highlighted)
) {
  background-color: var(--color-neutral-gray-150);
}

:global(.app-select__popper .el-select-dropdown__item.is-disabled) {
  color: var(--color-neutral-gray-300);
}

// el-select-v2는 가상 목록을 직접 그리므로 일반 셀렉트의 flex 목록 스타일을 적용하면
// 옵션 위치 계산이 어긋난다. 공통 드롭다운의 간격과 상태 색상은 유지하되, 가상 목록의
// 레이아웃은 Element Plus 기본 구조를 따른다.
:global(.app-select__popper--virtualized .el-select-dropdown__list.el-vl__window) {
  display: block;
  margin: 2px 0;
  padding: 0;
}

:global(.app-select__popper--virtualized .el-select-dropdown__item) {
  display: flex;
  align-items: center;
  height: 32px;
  min-height: 32px;
  margin: 0;
  padding: 0;
  background-color: transparent;
}

:global(.app-select__popper--virtualized .el-select-dropdown__item .app-dropdown-item) {
  flex: 0 0 calc(100% - 8px);
  margin: 0 4px;
}
</style>
