import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [vue()],
    server: {
      // ngrok 터널 주소로 개발 서버 접속 허용 (서브도메인이 바뀌어도 되도록 도메인 전체 허용)

      proxy: {
        '/api/v1': {
          target: env.VITE_API_PROXY_TARGET,
          changeOrigin: true,
          headers: {
            'ngrok-skip-browser-warning': '1',
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "@/styles/tokens/_index.scss" as *;',
        },
      },
    },
  }
})
