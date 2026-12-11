/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_GROUP_NODE_TYPE?: 'SHOP' | 'MAINLINE'
  readonly VITE_SKF_API_BASE_URL?: string
  readonly VITE_SKF_API_PROXY_TARGET?: string
  readonly VITE_SKF_TREE_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
