const globals = require('globals')
const { base, DOM_FORBIDDEN_PACKAGES, REPOSITORY_ENGINE_PATH, SANITIZE_HTML_PATH } = require('../../eslint.base')

const UI_FORBIDDEN_PACKAGES = [
    'react-i18next',
    'expo-router',
    'expo-file-system',
    'expo-sharing',
    'expo-image-picker'
]

const UI_APP_FOLDERS = [
    '@/shared/**',
    '@/features/**',
    '@/icons/**',
    '@/i18n/**',
    '@/translations/**',
    '@notes/editor/**'
]

module.exports = [
    ...base,
    {
        files: ['src/shared/constants/note-filename.js'],
        rules: { 'no-control-regex': 'off' }
    },
    {
        files: ['src/ui/**/*.js'],
        rules: {
            'no-restricted-imports': ['error', {
                paths: [REPOSITORY_ENGINE_PATH, SANITIZE_HTML_PATH, ...UI_FORBIDDEN_PACKAGES.map((name) => ({
                    name,
                    message: 'src/ui must not depend on the app: pass data in through props.'
                }))],
                patterns: [{
                    group: UI_APP_FOLDERS,
                    message: 'src/ui must not import app code: pass data in through props or use ui/tokens.'
                }]
            }]
        }
    },
    {
        files: [
            'src/shared/**/*.js',
            'app/**/*.js',
            'src/features/!(editor)/**/*.js',
            'src/features/editor/native/**/*.js'
        ],
        ignores: ['src/shared/utils/repository-engine.js', 'src/features/editor/native/markdown-input.js', '**/__tests__/**'],
        rules: {
            'no-restricted-imports': ['error', {
                paths: [REPOSITORY_ENGINE_PATH, SANITIZE_HTML_PATH],
                patterns: [{
                    group: ['@notes/editor/dom/**', '!@notes/editor/dom/constants', '!@notes/editor/dom/constants/*'],
                    message: 'WebView code is private to the editor: reach it through the editor native entry.'
                }]
            }]
        }
    },
    {
        files: ['widgets/**/*.js'],
        languageOptions: {
            globals: Object.fromEntries(['Spacer'].map((name) => [name, 'readonly']))
        }
    },
    {
        files: ['**/__tests__/**', '**/*.test.js', '**/__perf__/**', 'src/shared/hooks/__fixtures__/**'],
        languageOptions: { globals: globals.jest }
    }
]
