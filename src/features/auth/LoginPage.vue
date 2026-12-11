<template>
  <main class="login-page">
    <div class="login-page__visual" aria-hidden="true" />
    <div class="login-page__content">
      <LoginPanel />
    </div>
  </main>
</template>

<script setup lang="ts">
import LoginPanel from '@/features/auth/components/LoginPanel.vue'
</script>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--color-neutral-white);

  &__visual {
    align-self: stretch;
    flex: 0 0 50%;
    min-height: 100vh;
    background: var(--color-neutral-gray-150) url('/images/login.webp') center / cover no-repeat;
  }

  &__content {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 100vh;
    padding: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
}

@media (max-width: 960px) {
  .login-page {
    justify-content: center;

    &__visual {
      display: none;
    }

    &__content {
      min-height: 100vh;
      padding: 24px;
    }
  }
}
</style>
