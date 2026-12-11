import js from '@eslint/js'
import prettier from '@vue/eslint-config-prettier'
import tseslint from '@vue/eslint-config-typescript'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import unusedImports from 'eslint-plugin-unused-imports'
import pluginVue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'

export default [
  {
    // 빌드 산출물과 설치 패키지는 린트 대상에서 제외한다.
    ignores: [
      'dist',
      'coverage',
      'node_modules',
      '.pnpm-store',
      'storybook-static',
      'src/apis/generated/schema.ts',
    ],
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  ...tseslint(),
  {
    // Vue SFC는 template/script를 함께 해석할 수 있도록 전용 parser를 사용한다.
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
    },
  },
  {
    plugins: {
      'simple-import-sort': simpleImportSort,
      'unused-imports': unusedImports,
    },
    rules: {
      // import 순서를 고정해서 diff를 줄이고 파일 스캔을 쉽게 한다.
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      // 사용하지 않는 import는 빠르게 제거해서 불필요한 노이즈를 줄인다.
      'unused-imports/no-unused-imports': 'error',
      // 의도적으로 무시하는 값은 `_` prefix를 붙여 예외 처리한다.
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      // TODO: 사용 고민
      'vue/multi-word-component-names': [
        'error',
        {
          ignores: ['App', 'Icon', 'Panel', 'Typography', 'Chart'],
        },
      ],
    },
  },
  // Prettier와 충돌하는 포맷팅 규칙은 비활성화한다.
  prettier,
]
