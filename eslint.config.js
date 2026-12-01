import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import pluginVue from 'eslint-plugin-vue';
import prettier from 'eslint-config-prettier';

/**
 * ESLint 扁平配置（需求 -17 工程化 C）
 * - JS 与 TS 基础规则
 * - Vue 3 推荐规则（关掉与业务无关的「组件名必须多词」）
 * - 最后用 prettier 关掉所有排版类规则，排版交给 Prettier
 * 目标：零警告。规则冲突时改代码，不放宽规则。
 */
export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'android/**',
      'ios/**',
      'src-tauri/target/**',
      'docs/**',
      'asset-library/**',
      'public/sw.js',
      '**/*.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser },
    },
  },
  {
    rules: {
      // 页面文件统一叫 index.vue，不强制多词
      'vue/multi-word-component-names': 'off',
      // 属性顺序不做硬性要求，避免大面积重排
      'vue/attributes-order': 'off',
      'vue/html-self-closing': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/html-indent': 'off',
      'vue/html-closing-bracket-newline': 'off',
      // 条款页与图标组件需要渲染本地受控的 HTML/SVG，来源不含用户输入以外的脚本
      'vue/no-v-html': 'off',
      // TS 自己会查未定义标识符，no-undef 在 TS/Vue 里只会误报
      'no-undef': 'off',
      // 允许以 _ 开头的未用参数（事件回调占位）
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
    },
  },
  prettier,
];
