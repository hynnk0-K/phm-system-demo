<template>
  <AppModal
    :model-value="modelValue"
    title="다국어코드 맵핑"
    width="888px"
    cancel-label="취소"
    confirm-label="저장"
    @confirm="save"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="i18n-code-mapping-modal">
      <ContentSurface :padding="16" class="i18n-code-mapping-modal__filter">
        <FilterBar @search="refresh">
          <AppInput v-model="filters.i18nCode" label="다국어코드" size="md" :width="200" />
          <AppInput v-model="filters.i18nName" label="다국어 명" size="md" :width="200" />
        </FilterBar>
      </ContentSurface>

      <ContentSection title="다국어" class="i18n-code-mapping-modal__content">
        <AppTable
          v-model:page="page"
          v-model:page-size="pageSize"
          :columns="columns"
          :data="rows"
          :total="total"
          :loading="loading"
          row-clickable
          :selected-row-ids="selectedRowIds"
          :get-row-id="(row) => row.id"
          @row-click="selectI18nCode"
        >
          <template #cell-useYn="{ row }">
            <AppSwitch
              :model-value="row.original.useYn"
              class="i18n-code-mapping-modal__switch"
              :aria-label="`${row.original.i18nCode || '다국어코드'} 사용여부`"
              @click.stop
            />
          </template>
        </AppTable>
      </ContentSection>
    </div>
  </AppModal>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { getI18nMessages, type I18nMessageResponse } from '@/apis/system/i18nMessagesApi'
import { AppInput, AppModal, AppSwitch } from '@/components/app'
import { FilterBar } from '@/components/common/filter'
import { ContentSection, ContentSurface } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'

interface I18nMappingRow {
  id: number
  i18nCode: string
  lang: string
  i18nName: string
  useYn: boolean
}

const props = defineProps<{
  modelValue: boolean
  i18nCode?: string
  i18nName?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  save: [mapping: { i18nCode: string; i18nName: string }]
}>()

const { locale } = useI18n()

const selectedI18nCode = ref('')
const filters = reactive({
  i18nCode: '',
  i18nName: '',
})

const columns: AppTableColumn<I18nMappingRow>[] = [
  {
    accessorKey: 'i18nCode',
    header: '다국어코드',
    width: 120,
    getCellRowSpan: getI18nCodeRowSpan,
  },
  { accessorKey: 'lang', header: '언어', width: 120 },
  { accessorKey: 'i18nName', header: '다국어 명', width: 520 },
  {
    id: 'useYn',
    accessorKey: 'useYn',
    header: '사용여부',
    width: 80,
    getCellRowSpan: getI18nCodeRowSpan,
  },
]

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<I18nMappingRow>(
  async ({ page, pageSize }) => {
    const result = await callApi(
      () =>
        getI18nMessages({
          page: page - 1,
          size: pageSize,
          sort: ['code,asc'],
          code: filters.i18nCode.trim() || undefined,
          text: filters.i18nName.trim() || undefined,
        }),
      {
        errorToast: { text: '다국어 목록을 불러오지 못했습니다.' },
      },
    )
    if (!result) return

    // 다국어코드 단위 셀 병합을 위해 code → lang 순으로 정렬한다.
    const data = result.data
      .map(mapMessageResponseToRow)
      .sort((a, b) => a.i18nCode.localeCompare(b.i18nCode) || a.lang.localeCompare(b.lang))

    return { data, total: result.total }
  },
  { immediate: false },
)

function mapMessageResponseToRow(item: I18nMessageResponse): I18nMappingRow {
  return {
    id: item.id,
    i18nCode: item.code,
    lang: (item.lang ?? '').toUpperCase(),
    i18nName: item.text,
    useYn: item.isUse ?? false,
  }
}

const selectedRowIds = computed(() =>
  rows.value.filter((row) => row.i18nCode === selectedI18nCode.value).map((row) => row.id),
)

watch(
  () => props.modelValue,
  async (isOpen) => {
    if (!isOpen) {
      return
    }

    filters.i18nCode = props.i18nCode ?? ''
    filters.i18nName = props.i18nName ?? ''
    selectedI18nCode.value = props.i18nCode ?? ''
    await refresh()
  },
)

function getI18nCodeRowSpan({
  rowIndex,
  rows,
}: {
  row: I18nMappingRow
  rowIndex: number
  rows: I18nMappingRow[]
}): number {
  const current = rows[rowIndex]

  if (rows[rowIndex - 1]?.i18nCode === current.i18nCode) {
    return 0
  }

  let span = 1
  while (rows[rowIndex + span]?.i18nCode === current.i18nCode) {
    span += 1
  }

  return span
}

function selectI18nCode(row: I18nMappingRow): void {
  selectedI18nCode.value = row.i18nCode
}

function close(): void {
  emit('update:modelValue', false)
}

function save(): void {
  const matched = rows.value.filter((row) => row.i18nCode === selectedI18nCode.value)
  const preferredLang = locale.value === 'en' ? 'EN' : 'KO'
  const picked = matched.find((row) => row.lang === preferredLang) ?? matched[0]

  emit('save', {
    i18nCode: selectedI18nCode.value,
    i18nName: picked?.i18nName ?? '',
  })
  close()
}
</script>

<style scoped lang="scss">
.i18n-code-mapping-modal {
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 480px;
  min-width: 0;
  &__filter {
    flex: 0 0 auto;
  }

  &__content {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }
}
</style>
