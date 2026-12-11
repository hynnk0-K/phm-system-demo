import { createRouter, createWebHistory } from 'vue-router'

import { useAuthStore } from '@/stores/auth'

import { routes } from './routes'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to) => {
  const authStore = useAuthStore()
  const isLoginPreview = to.name === 'login' && to.query.preview === '1'

  // 공개 라우트가 아닌데 세션이 없으면 로그인으로
  if (!to.meta.public && !authStore.isAuthenticated) {
    return { name: 'login' }
  }

  // 이미 로그인 상태에서 로그인 페이지 진입 시 홈으로
  if (to.name === 'login' && authStore.isAuthenticated && !isLoginPreview) {
    return { name: 'home' }
  }
})

router.afterEach((to) => {
  const pageTitle = typeof to.meta.title === 'string' ? to.meta.title : 'IPHM Frontend'
  document.title = `${pageTitle} | IPHM`
})
