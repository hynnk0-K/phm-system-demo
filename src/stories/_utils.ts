// Storybook Story 타입은 decorators가 contravariant라 일반 제네릭 제약을 걸기 어렵다.
// 입력 T를 그대로 전달하고 내부에서만 parameters.docs.source 구조로 좁혀 사용한다.

type ParametersHolder = {
  parameters?: {
    docs?: {
      source?: Record<string, unknown>
    } & Record<string, unknown>
  } & Record<string, unknown>
}

export function withSource<T>(story: T, source: string): T {
  const typed = story as T & ParametersHolder
  const merged = {
    ...typed,
    parameters: {
      ...typed.parameters,
      docs: {
        ...typed.parameters?.docs,
        source: {
          ...typed.parameters?.docs?.source,
          code: source,
        },
      },
    },
  }
  return merged as T
}
