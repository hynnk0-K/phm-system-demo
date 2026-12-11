<template>
  <HeaderPanelLayout :title="t('HEADER.MYPAGE')" scrollable @back="emit('back')">
    <div class="app-header-my-page__content">
      <HeaderMyPageProfile :user-name="userName" :department-name="departmentName" />
      <HeaderMyPagePassword />
    </div>
  </HeaderPanelLayout>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import HeaderPanelLayout from '../HeaderPanelLayout.vue'
import HeaderMyPagePassword from './HeaderMyPagePassword.vue'
import HeaderMyPageProfile from './HeaderMyPageProfile.vue'

const { t } = useI18n()

defineProps<{
  userName: string
  departmentName: string
}>()

const emit = defineEmits<{
  back: []
}>()
</script>

<style scoped lang="scss">
.app-header-my-page {
  &__content {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 16px;
  }
}
</style>
