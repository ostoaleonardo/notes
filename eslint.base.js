const js = require('@eslint/js')
const globals = require('globals')
const reactHooks = require('eslint-plugin-react-hooks')

const REPOSITORY_ENGINE_PATH = {
    name: '@notes/repository-engine',
    message: 'Use repositoryEngine from @/shared/utils/repository-engine: it is the only importer of the native module.'
}

const SANITIZE_HTML_PATH = {
    name: 'dompurify',
    message: 'Use sanitizeHtml from @notes/shared/utils/sanitize-html: it is the only place that sanitizes html.'
}

const DOM_FORBIDDEN_PACKAGES = [
    'react-native',
    'react-i18next',
    'expo-router',
    'expo-file-system',
    'expo-sharing',
    'expo-image-picker',
    'expo-asset',
    'expo-font'
]

const base = [
    js.configs.recommended,
    {
        plugins: { 'react-hooks': reactHooks },
        rules: {
            ...reactHooks.configs.recommended.rules,
            'react-hooks/exhaustive-deps': 'error',
            'no-unused-vars': ['error', { ignoreRestSiblings: true }],
            'eqeqeq': ['error', 'always', { null: 'ignore' }],
            'no-shadow': 'error',
            'no-return-await': 'error',
            'no-promise-executor-return': 'error'
        },
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            parserOptions: { ecmaFeatures: { jsx: true } },
            globals: { ...globals.browser, ...globals.node, __DEV__: 'readonly' }
        }
    },
]

module.exports = { base, DOM_FORBIDDEN_PACKAGES, REPOSITORY_ENGINE_PATH, SANITIZE_HTML_PATH }
