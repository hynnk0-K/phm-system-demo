<template>
  <HeaderPanelLayout
    :title="t('HEADER.CHANGE_LANGUAGE')"
    :footer-separated="false"
    @back="emit('back')"
  >
    <div class="app-header-language-panel__body">
      <AppSelect
        v-model="selectedLocale"
        :aria-label="t('HEADER.CHANGE_LANGUAGE')"
        full-width
        size="md"
        :options="languageOptions"
        :teleported="false"
      />
    </div>

    <template #footer>
      <div class="app-header-language-panel__actions">
        <AppButton
          class="app-header-language-panel__button"
          variant="line"
          size="md"
          full-width
          @click="emit('back')"
        >
          <Typography as="span" variant="label-lg-sb" color="var(--color-neutral-gray-700)">
            {{ t('BUTTON.CANCEL') }}
          </Typography>
        </AppButton>
        <AppButton
          class="app-header-language-panel__button"
          variant="fill"
          size="md"
          full-width
          @click="handleConfirm"
        >
          <Typography as="span" variant="label-lg-sb" color="var(--color-neutral-white)">
            {{ t('BUTTON.CONFIRM') }}
          </Typography>
        </AppButton>
      </div>
    </template>
  </HeaderPanelLayout>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { changeMyLanguage } from '@/apis/auth/authApi'
import { AppButton, AppSelect, Typography } from '@/components/app'
import { useCodeOptions } from '@/composables/useCodeOptions'
import { type AppLocale, i18n, normalizeLocale, setLocale } from '@/i18n'
import { callApi } from '@/utils/api/callApi'

import HeaderPanelLayout from './HeaderPanelLayout.vue'

const { t } = useI18n()

const emit = defineEmits<{
  back: []
}>()

const { options: codeOptions } = useCodeOptions('LANGUAGE')
const languageOptions = computed(() =>
  codeOptions.value.map((option) => ({
    label: option.label,
    value: normalizeLocale(option.value),
  })),
)

// 현재 적용된 언어를 초기값으로 사용
const selectedLocale = ref<AppLocale>(normalizeLocale(i18n.global.locale.value))

async function handleConfirm(): Promise<void> {
  const result = await callApi(() => changeMyLanguage({ language: selectedLocale.value }), {
    errorToast: { text: t('HEADER.CHANGE_LANGUAGE_ERROR'), title: t('HEADER.CHANGE_LANGUAGE') },
  })

  if (!result) {
    return
  }

  await setLocale(selectedLocale.value)
  emit('back')
}
</script>

<style scoped lang="scss">
.app-header-language-panel {
  &__body {
    display: flex;
    align-items: flex-start;
    height: 80px;
    padding: 16px;
  }

  &__actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  &__button {
    height: 36px;
  }
}
</style>
