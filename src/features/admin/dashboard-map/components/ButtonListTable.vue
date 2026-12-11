<template>
  <ContentSection title="버튼 목록" class="button-list-table">
    <AppTable
      :columns="columns"
      :data="buttons"
      class="button-list-table__table"
      fit-width
      hide-footer
      :show-row-number="false"
      empty-text="등록된 버튼이 없습니다."
    >
      <template #header-remove>
        <span class="button-list-table__action-header">제거</span>
      </template>

      <template #header-add>
        <span class="button-list-table__action-header">추가</span>
      </template>

      <template #cell-title="{ row }">
        <span
          class="button-list-table__title"
          :class="{ 'button-list-table__title--clickable': row.original.mapped }"
          @click="handleTitleClick(row.original)"
        >
          <Typography variant="label-md-r" :color="getTitleColor(row.original)" ellipsis>
            {{ row.original.title }}
          </Typography>
        </span>
      </template>

      <template #cell-remove="{ row }">
        <AppButton
          class="button-list-table__action-button"
          variant="line"
          size="xs"
          :disabled="loading || !row.original.mapped"
          aria-label="버튼 제거"
          @click="emit('remove', row.original.linkId)"
        >
          제거
        </AppButton>
      </template>

      <template #cell-add="{ row }">
        <AppButton
          class="button-list-table__action-button"
          size="xs"
          variant="line"
          tone="primary"
          :disabled="
            loading || !placeable || row.original.mapped || row.original.registeredElsewhere
          "
          aria-label="버튼 추가"
          @click="emit('select', row.original)"
        >
          추가
        </AppButton>
      </template>
    </AppTable>
  </ContentSection>
</template>

<script setup lang="ts">
import { AppButton, Typography } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn } from '@/components/data-table'

export interface ButtonListRow {
  linkId: number
  title: string
  mapped: boolean
  // 같은 라인의 다른 도면에 이미 등록된 버튼 — 현재 도면에는 추가 불가
  registeredElsewhere: boolean
}

// placeable: 도면 이미지가 표시되는 상태에서만 마커 추가 허용
defineProps<{ buttons: ButtonListRow[]; loading?: boolean; placeable?: boolean }>()

const emit = defineEmits<{
  remove: [linkId: number]
  select: [row: ButtonListRow]
  activate: [linkId: number]
}>()

const columns: AppTableColumn<ButtonListRow>[] = [
  { id: 'title', accessorKey: 'title', header: '버튼명' },
  { id: 'remove', header: '제거', width: 60 },
  { id: 'add', header: '추가', width: 60 },
]

function handleTitleClick(row: ButtonListRow): void {
  // 현재 도면에 등록된 버튼만 클릭 시 도면 마커 활성화
  if (row.mapped) {
    emit('activate', row.linkId)
  }
}

function getTitleColor(row: ButtonListRow): string {
  // 현재 도면에 등록 → primary, 다른 도면에 등록 → 비활성, 미등록 → 기본
  if (row.mapped) {
    return 'var(--color-primary-500)'
  }
  if (row.registeredElsewhere) {
    return 'var(--color-neutral-gray-500)'
  }
  return 'var(--color-neutral-black)'
}
</script>

<style scoped lang="scss">
.button-list-table {
  min-width: 0;
  min-height: 0;

  &__title {
    display: inline-flex;
    min-width: 0;
    max-width: 100%;

    &--clickable {
      cursor: pointer;
    }
  }

  &__action-header {
    display: block;
    width: 100%;
    text-align: center;
  }

  &__action-button {
    width: 48px;
    min-width: 48px;
    height: 36px;
    padding: 0 12px;
  }

  &__table {
    background: var(--color-secondary-navy-200);

    :deep(.data-table__th) {
      background: var(--color-secondary-navy-300);
    }

    :deep(.data-table__th:not(:first-child)) {
      padding: 0 4px;
      text-align: center;
    }

    :deep(.data-table__th:not(:first-child) .data-table__th-content) {
      justify-content: center;
    }

    :deep(.data-table__td:not(:first-child)) {
      padding: 4px;
      text-align: center;
    }
  }
}
</style>
