<template>
  <ContentSection title="그룹코드 목록" class="group-code-table">
    <template #header-right>
      <AppButton size="sm" variant="line" @click="openSettingsModal">설정</AppButton>
    </template>

    <AppTable
      v-model:page="page"
      v-model:page-size="pageSize"
      :columns="columns"
      :data="rows"
      :total="total"
      :loading="loading"
      row-clickable
      :get-row-id="(row) => row.code"
      :selected-row-ids="selectedGroupCode ? [selectedGroupCode] : []"
      @row-click="(row) => emit('update:selectedGroupCode', row.code)"
    />

    <GroupCodeSettingsModal v-model="settingsModalOpen" @saved="refresh" />
  </ContentSection>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { type CodeGroupResponse, getCodeGroups } from '@/apis/system/codesApi'
import { AppButton } from '@/components/app'
import { ContentSection } from '@/components/common/layout'
import { AppTable, type AppTableColumn, useAppTableData } from '@/components/data-table'
import { callApi } from '@/utils/api/callApi'

import GroupCodeSettingsModal from './GroupCodeSettingsModal.vue'

defineProps<{
  selectedGroupCode?: string
}>()

const emit = defineEmits<{
  'update:selectedGroupCode': [code: string]
}>()

const columns: AppTableColumn<CodeGroupResponse>[] = [{ accessorKey: 'code', header: '그룹코드' }]

const settingsModalOpen = ref(false)

const { rows, total, loading, page, pageSize, refresh } = useAppTableData<CodeGroupResponse>(
  ({ page, pageSize }) =>
    callApi(() => getCodeGroups({ page: page - 1, size: pageSize }), {
      errorToast: { text: '그룹코드 목록을 불러오지 못했습니다.' },
    }),
)

function openSettingsModal() {
  settingsModalOpen.value = true
}
</script>

<style scoped lang="scss">
.group-code-table {
  height: 100%;
}
</style>
