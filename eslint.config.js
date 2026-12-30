const globals = require('globals')
const { base, DOM_FORBIDDEN_PACKAGES, REPOSITORY_ENGINE_PATH, SANITIZE_HTML_PATH } = require('./eslint.base')

const APP_PATTERN = {
    group: ['@/**', '**/apps/**', '@notes/mobile', '@notes/mobile/**'],
    message: 'Packages cannot import app code.'
}

const restrictImports = (patterns) => ({
    'no-restricted-imports': ['error', {
        paths: [REPOSITORY_ENGINE_PATH, SANITIZE_HTML_PATH, ...DOM_FORBIDDEN_PACKAGES.map((name) => ({
            name,
            message: 'This code runs in the WebView: it cannot depend on React Native or Expo native modules.'
        }))],
        patterns
    }]
})

module.exports = [
    ...base,
    {
        files: ['packages/editor/**/*.js'],
        ignores: ['**/__tests__/**', '**/dom-tests/**', '**/__perf__/**'],
        rules: restrictImports([APP_PATTERN])
    },
    {
        files: ['packages/shared/**/*.js'],
        ignores: ['**/__tests__/**', 'packages/shared/utils/sanitize-html.js'],
        rules: restrictImports([APP_PATTERN, {
            group: ['@notes/editor', '@notes/editor/**'],
            message: 'shared cannot depend on the editor.'
        }])
    },
    {
        files: ['**/__tests__/**', '**/*.test.js', '**/__perf__/**'],
        languageOptions: { globals: globals.jest }
    }
]
