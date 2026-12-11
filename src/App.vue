<template>
  <RouterView />
  <ToastContainer />
  <FeedbackModal />
</template>

<script setup lang="ts">
import { FeedbackModal, ToastContainer } from '@/components/common/feedback'
</script>
