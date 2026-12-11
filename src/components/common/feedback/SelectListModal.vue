<template>
  <AppModal
    :model-value="modelValue"
    :title="title"
    :width="width"
    :cancel-label="cancelLabel"
    :confirm-label="saveLabel"
    :confirm-disabled="currentId === undefined"
    @update:model-value="emit('update:modelValue', $event)"
    @confirm="save"
    @closed="resetState"
  >
    <div class="select-list-modal" :style="bodyStyle">
      <FormField :label="filterLabel" :label-width="labelWidth" align="center" full>
        <AppInput v-model="keyword" size="sm" full-width :placeholder="filterPlaceholder">
          <template #suffix>
            <Icon name="search" :size="16" color="var(--color-neutral-gray-500)" />
          </template>
        </AppInput>
      </FormField>

      <DataTable
        class="select-list-modal__table"
        :columns="columns"
        :data="filteredItems"
        :total="filteredItems.length"
        :page="1"
        :page-size="filteredItems.length || 1"
        :selected-row-ids="currentId !== undefined ? [currentId] : []"
        :get-row-id="getRowId"
        row-clickable
        hide-footer
        fit-width
        @row-click="handleRowClick"
        @row-dblclick="handleRowDblClick"
      >
        <template v-for="(_, slotName) in $slots" :key="slotName" #[slotName]="slotData">
          <slot :name="slotName" v-bind="slotData ?? {}" />
        </template>
      </DataTable>
    </div>
  </AppModal>
</template>

<script setup lang="ts" generic="TRow extends object">
import { computed, ref, watch } from 'vue'

import { AppInput, AppModal, Icon } from '@/components/app'
import { FormField } from '@/components/common/form'
import { DataTable, type DataTableColumn } from '@/components/data-table'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    title: string
    filterLabel: string
    items: TRow[]
    columns: DataTableColumn<TRow>[]
    getRowId: (row: TRow) => string | number
    searchKeys: (keyof TRow)[]
    selectedId?: string | number
    width?: string | number
    height?: string | number
    labelWidth?: number
    filterPlaceholder?: string
    saveLabel?: string
    cancelLabel?: string
  }>(),
  {
    selectedId: undefined,
    width: '514px',
    height: '329px',
    labelWidth: 68,
    filterPlaceholder: '검색',
    saveLabel: '저장',
    cancelLabel: '취소',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  select: [row: TRow]
}>()

const keyword = ref('')
const currentId = ref<string | number | undefined>(undefined)

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) return
    keyword.value = ''
    currentId.value = props.selectedId
  },
)

const filteredItems = computed(() => {
  const searchKeyword = keyword.value.trim().toLowerCase()
  if (!searchKeyword) return props.items

  return props.items.filter((row) =>
    props.searchKeys.some((key) =>
      String(row[key] ?? '')
        .toLowerCase()
        .includes(searchKeyword),
    ),
  )
})

const bodyStyle = computed(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}))

function handleRowClick(row: TRow): void {
  currentId.value = props.getRowId(row)
}

function handleRowDblClick(row: TRow): void {
  currentId.value = props.getRowId(row)
  save()
}

function save(): void {
  if (currentId.value === undefined) return
  const selected = props.items.find((row) => props.getRowId(row) === currentId.value)
  if (selected) {
    emit('select', selected)
  }
  emit('update:modelValue', false)
}

function resetState(): void {
  keyword.value = ''
  currentId.value = undefined
}
</script>

<style scoped lang="scss">
.select-list-modal {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;

  &__table {
    flex: 1 1 auto;
    min-height: 0;
  }
}
</style>
