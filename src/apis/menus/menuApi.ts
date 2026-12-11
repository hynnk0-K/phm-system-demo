import type { components } from '@/apis/generated'

// 헤더 메뉴는 /auth/me(LoginResponse.menus)를 단일 소스로 쓴다.
// 별도 /menus/tree 호출은 하지 않으며, 메뉴 트리 항목 타입만 공유한다.
export type MenuTreeItem = components['schemas']['MenuTreeResponse']
