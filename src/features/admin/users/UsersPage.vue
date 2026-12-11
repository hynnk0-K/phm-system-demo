<template>
  <div class="users-page">
    <PageHeaderContent>
      <UsersFilter
        :filters="filters"
        :role-options="roleOptions"
        @update-filter="updateFilter"
        @reset="handleReset"
        @search="handleSearch"
      />
    </PageHeaderContent>

    <ContentSurface class="users-page__body">
      <UsersTable :applied-filters="appliedFilters" :role-options="roleOptions" />
    </ContentSurface>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { getRoleList } from '@/apis/roles/roleApi'
import { ContentSurface, PageHeaderContent } from '@/components/common/layout'
import { useSearchFilter } from '@/composables/useSearchFilter'
import { callApi } from '@/utils/api/callApi'

import UsersFilter from './components/UsersFilter.vue'
import UsersTable from './components/UsersTable.vue'
import type { RoleOption, UserFilterKey } from './types'

const { filters, appliedFilters, handleSearch, handleReset, updateFilter } =
  useSearchFilter<UserFilterKey>({
    fields: [
      { key: 'empNo', label: '사번' },
      { key: 'name', label: '사용자명' },
      { key: 'roleCode', label: '역할' },
      { key: 'manageShops', label: '메인라인' },
    ],
  })

const roleOptions = ref<RoleOption[]>([])

onMounted(async () => {
  const roles = await callApi(() => getRoleList(), {
    errorToast: { text: '역할 목록을 불러오지 못했습니다.' },
  })
  if (roles) {
    roleOptions.value = roles.map((role) => ({ value: role.code, label: role.name }))
  }
})
</script>

<style scoped lang="scss">
.users-page {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  min-height: 0;

  &__body {
    flex: 1 1 auto;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: 16px;
  }
}
</style>
