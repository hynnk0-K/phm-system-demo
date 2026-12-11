# AGENTS.md

## 목적

- 이 문서는 `src/components/app` 레이어의 규칙을 정의한다.
- 이 레이어는 화면에서 직접 꺼내서 사용하는 앱 전역 표준 UI 컴포넌트를 둔다.
- 외부 UI 라이브러리 의존성은 가능한 한 이 레이어 안에서 흡수한다.

## 역할

- `app` 컴포넌트는 화면에서 직접 import 해서 사용하는 앱 전역 표준 UI 레이어다.
- Element Plus 같은 외부 UI 라이브러리 wrapper와 앱 고유의 foundation UI를 함께 이 레이어에서 관리한다.
- 화면에서 반복되는 공통 UI 규칙은 우선 이 레이어에서 관리한다.
- 특정 도메인에서만 쓰는 조합형 UI는 `app`이 아니라 해당 `feature` 또는 `components/common`에 둔다.

## 네이밍

- 앱 표준 컴포넌트는 `AppButton`, `AppInput`처럼 `App` prefix를 사용한다.
- 단, `Typography`, `Icon`처럼 foundation 성격이 강하고 팀에서 이미 표준 이름으로 쓰는 컴포넌트는 예외로 둘 수 있다.
- 파일명과 컴포넌트명은 PascalCase를 사용한다.

## 공통 인터페이스 원칙

- 공통으로 반복되는 props 이름은 가능한 한 모든 app 컴포넌트에서 일관되게 맞춘다.
- `size`, `variant`, `disabled`, `loading`, `fullWidth` 같은 상태 이름은 가능한 한 공통 규칙을 따른다.
- 외부 라이브러리의 props 이름을 그대로 퍼뜨리지 말고 앱 기준 인터페이스를 우선 정의한다.
- 아직 확정되지 않은 디자인 토큰이나 복잡한 옵션은 성급하게 추상화하지 않는다.

## 구현 원칙

- 초기에 wrapper는 얇게 시작한다.
- 외부 라이브러리 기능을 모두 노출하지 않는다.
- 실제로 반복되는 요구가 확인된 뒤 props와 slot을 확장한다.
- 스타일은 현재 디자인 시스템이 없더라도 이후 토큰을 연결하기 쉬운 class 구조로 작성한다.
- variant, 상태, 색상, border, shadow 같은 시각 스타일은 컴포넌트 SCSS에서 관리한다.
- 접근성에 영향을 주는 기본 속성은 제거하지 않는다.
- `Typography`의 기본 텍스트 색상은 `gray-800`으로 유지한다.
- `Typography` 사용 시 `gray-800`은 별도 지정하지 않는다.
- `Typography`의 색상 변경은 class에서 텍스트 색을 주지 말고 `color` prop으로만 처리한다.
- `Typography`의 line-height는 기본적으로 variant 토큰을 유지하고, 필요한 경우에만 `lineHeight` prop으로 예외 처리한다.

## Storybook 원칙

- app 컴포넌트는 가능하면 Storybook story를 함께 작성한다.
- Storybook 파일은 컴포넌트 폴더에 섞지 않고 `src/stories` 아래에 분리한다.
- Storybook은 Docs 중심으로 사용한다.
- story는 Docs 안에서 한눈에 비교할 수 있는 형태를 우선한다.
- `Variants`, `Sizes`, `States`처럼 비교 목적이 분명한 story를 먼저 만든다.
- 특별한 이유가 없으면 `Playground` 같은 자유 조작용 story를 먼저 늘리지 않는다.

## 승격/분리 기준

- 외부 UI 라이브러리 wrapper 성격이면 `app`에 둔다.
- 앱 전역에서 반복 사용하는 기초 UI 요소와 foundation 성격의 컴포넌트도 `app`에 둔다.
- 여러 화면에서 재사용되는 조합형 UI면 `components/common`을 검토한다.
- 특정 도메인에서만 쓰는 UI면 해당 `feature` 내부에 둔다.
