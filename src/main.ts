import 'element-plus/dist/index.css'
import './styles/main.scss'

import ElementPlus from 'element-plus'
import { createPinia } from 'pinia'
import { createApp } from 'vue'

import App from './App.vue'
import { i18n, initializeI18n, normalizeLocale, setLocale } from './i18n'
import { router } from './router'
import { shouldRestoreSession, useAuthStore } from './stores/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(ElementPlus)
app.use(i18n)

async function initializeApp(): Promise<void> {
  const authStore = useAuthStore()

  initializeI18n()

  // 로그인 이력이 있을 때만 /me로 세션 복원
  if (shouldRestoreSession()) {
    await authStore.initAuth()
  }

  // 로그인된 사용자는 서버에 저장된 언어가 우선 (새로고침 시에도 서버값으로 동기화)
  if (authStore.user?.language) {
    await setLocale(normalizeLocale(authStore.user.language))
  }

  app.use(router)
  app.mount('#app')
}

initializeApp().catch((error) => {
  console.error('앱 초기화에 실패했습니다.', error)
})
