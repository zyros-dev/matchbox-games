const js = require('@eslint/js');
const html = require('eslint-plugin-html');
const globals = require('globals');

module.exports = [
  { ignores: ['node_modules/'] },
  js.configs.recommended,
  {
    files: ['**/*.html', 'kit.js'],
    plugins: { html },
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, Kit: 'readonly' } },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  {
    files: ['tools/**/*.js', 'eslint.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser, Kit: 'readonly' } },
  },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['warn', { caughtErrors: 'none', args: 'none' }],
      'no-useless-assignment': 'warn',
      'no-implied-eval': 'error',
      'no-eval': 'error',
      'no-alert': 'error',
      'no-self-compare': 'error',
      'no-unmodified-loop-condition': 'warn',
    },
  },
];
