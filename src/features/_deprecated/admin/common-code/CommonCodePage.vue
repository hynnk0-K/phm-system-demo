<template>
  <ContentSurface class="common-code-page">
    <GroupCodeTable v-model:selected-group-code="selectedGroupCode" />

    <div class="common-code-page__right">
      <CommonCodeTable :group-code="selectedGroupCode" />
    </div>
  </ContentSurface>
</template>

<script setup lang="ts">
// TODO(공통표준 이관): 저장이 아직 옛 수동 handleSave → 공통 saveCheckedRows/requiredFields/
//   hasFieldError로 이관 필요. 단 #4 숫자 컨벤션(sortOrder: number | '' + parseSortOrder 3중복)을
//   문자열+optionalNumber 표준으로 통일하는 게 선행. 모달(GroupCodeSettingsModal/I18nCodeMappingModal)은
//   saveCheckedRows 반환 boolean으로 emit('saved')/닫기 검증 필요. 기준: src/components/data-table/README.md
import { ref } from 'vue'

import { ContentSurface } from '@/components/common/layout'

import CommonCodeTable from './components/CommonCodeTable.vue'
import GroupCodeTable from './components/GroupCodeTable.vue'

const selectedGroupCode = ref<string>()
</script>

<style scoped lang="scss">
.common-code-page {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(280px, 300px) minmax(0, 1fr);
  gap: 16px;
  padding: 16px;

  &__right {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
}
</style>
