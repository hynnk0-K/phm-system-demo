<template>
  <main class="not-found-page">
    <section class="not-found-page__content">
      <Typography as="h1" variant="title-md">페이지를 찾을 수 없습니다</Typography>
      <Typography as="p" variant="body-md-r" color="var(--color-neutral-gray-600)">
        요청하신 주소가 없거나 이동되었습니다. 홈으로 돌아가서 다시 확인해 주세요.
      </Typography>

      <div class="not-found-page__actions">
        <AppButton variant="line" @click="handleBack">이전 페이지</AppButton>
        <AppButton @click="handleGoHome">홈으로 이동</AppButton>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

import { AppButton, Typography } from '@/components/app'

const router = useRouter()

function handleBack(): void {
  router.back()
}

async function handleGoHome(): Promise<void> {
  await router.push('/')
}
</script>

<style scoped lang="scss">
.not-found-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px;
  background-color: var(--color-neutral-gray-200);

  &__content {
    width: 100%;
    max-width: 520px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 40px 32px;
    text-align: center;
    background-color: var(--color-neutral-white);
    border: 1px solid var(--color-neutral-gray-300);
    border-radius: 16px;
  }

  &__actions {
    display: flex;
    gap: 12px;
    margin-top: 12px;
  }
}
</style>
