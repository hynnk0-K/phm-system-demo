<template>
  <ContentSurface class="menu-page">
    <div class="menu-page__left">
      <MenuListTable v-model:selected-menu-code="selectedMenuCode" />
    </div>

    <div class="menu-page__right">
      <MenuChildTable :selected-menu-code="selectedMenuCode" />
    </div>
  </ContentSurface>
</template>

<script setup lang="ts">
// TODO(공통표준 이관): 저장이 아직 옛 수동 handleSave → 공통 saveCheckedRows/requiredFields/
//   hasFieldError로 이관 필요. 단 #4 숫자 컨벤션(sortOrder: number | '' + parseSortOrder 3중복)을
//   문자열+optionalNumber 표준으로 통일하는 게 선행. 기준: src/components/data-table/README.md
import { ref } from 'vue'

import { ContentSurface } from '@/components/common/layout'

import MenuChildTable from './components/MenuChildTable.vue'
import MenuListTable from './components/MenuListTable.vue'

const selectedMenuCode = ref<string>()
</script>

<style scoped lang="scss">
.menu-page {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  gap: 16px;
  padding: 16px;

  &__left,
  &__right {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
}
</style>
