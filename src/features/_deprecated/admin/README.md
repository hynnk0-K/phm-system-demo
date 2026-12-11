# \_deprecated

설계에서 빠져 더 이상 활성 사용하지 않는 admin 화면들을 **삭제 전 임시 보관**하는 영역.

## 규칙

- 이 폴더 하위는 표준 feature 구조로 보지 않는다. 신규 작업·확장을 여기 두지 않는다.
- 활성 feature(`equipment`, `users`, `sensor-bulk`, `system-connection`, `shop`, `plc`)는 이 폴더를 import 하지 않는다.
- 라우트는 유지된 상태이며(import 경로만 `_deprecated/`로 이동), 화면은 그대로 접근 가능하다.
- 보관 목적이므로 확인 후 폴더와 해당 라우트(`src/router/routes.ts`)를 함께 제거한다.

## 보관 항목 (2026-06-11 격리)

| 폴더        | 라우트 path       |
| ----------- | ----------------- |
| common-code | admin/common-code |
| diag-type   | admin/diag-type   |
| history     | admin/history     |
| i18n        | admin/i18n        |
| menu        | admin/menu        |
| tree        | admin/tree        |

> 참고: 런타임 다국어 처리는 `src/i18n/`이며 이 폴더의 `i18n`(번역 관리 화면)과 별개다.
