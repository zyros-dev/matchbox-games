const js = require('@eslint/js');
const html = require('eslint-plugin-html');
const globals = require('globals');
const ts = require('typescript-eslint');

module.exports = [
  { ignores: ['node_modules/', 'assets/', 'sw.js', '.claude/'] },
  js.configs.recommended,
  {
    files: ['**/*.html', 'kit.js'],
    plugins: { html },
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, Kit: 'readonly' } },
  },
  { files: ['src/sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  {
    files: ['tools/**/*.js', 'eslint.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser, Kit: 'readonly' } },
  },
  { files: ['tools/**/*.mjs'], languageOptions: { globals: globals.node } },
  ...[...ts.configs.strictTypeChecked, ...ts.configs.stylisticTypeChecked].map((c) => ({ ...c, files: ['**/*.ts'] })),
  {
    files: ['**/*.ts'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: __dirname } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/strict-boolean-expressions': ['error', { allowNullableBoolean: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-shadow': 'error',
      eqeqeq: 'error',
    },
  },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-useless-assignment': 'warn',
      'no-implied-eval': 'error',
      'no-eval': 'error',
      'no-alert': 'error',
      'no-self-compare': 'error',
      'no-unmodified-loop-condition': 'warn',
    },
  },
  { files: ['**/*.{js,mjs,html}'], rules: { 'no-unused-vars': ['warn', { caughtErrors: 'none', args: 'none' }] } },
];
