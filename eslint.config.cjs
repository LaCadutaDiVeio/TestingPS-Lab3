const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
    { ignores: ['**/node_modules/**', '**/dist/**', 'coverage/**', 'playwright-report/**', 'test-results/**'] },
    {
        files: ['backend/**/*.js', 'tests/**/*.cjs', 'scripts/**/*.cjs', 'playwright.config.cjs'],
        ...js.configs.recommended,
        languageOptions: { globals: globals.node, sourceType: 'commonjs', ecmaVersion: 'latest' },
        rules: { ...js.configs.recommended.rules, 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] }
    }
];
