const { withAndroidManifest, withInfoPlist, AndroidConfig } = require('expo/config-plugins')

const VIEW_ACTION = 'android.intent.action.VIEW'
const DEFAULT_CATEGORY = 'android.intent.category.DEFAULT'
const BROWSABLE_CATEGORY = 'android.intent.category.BROWSABLE'
const ANY_MIME_TYPE = '*/*'
const ANY_HOST = '*'
const MARKDOWN_PATH_PATTERN = '.*\\\\.md'

const MARKDOWN_UTI = 'net.daringfireball.markdown'
const MARKDOWN_DOCUMENT = 'Markdown Document'
const PLAIN_TEXT_UTI = 'public.plain-text'
const MARKDOWN_EXTENSIONS = ['md', 'markdown']
const EDITOR_ROLE = 'Editor'
const ALTERNATE_RANK = 'Alternate'

const { intentScheme: CONTENT_SCHEME, markdownMimeTypes: MARKDOWN_MIME_TYPES } = require('../src/shared/constants/import-sources.json')

const actionOf = (name) => ({ $: { 'android:name': name } })

const mimeData = (mimeType) => ({ $: { 'android:mimeType': mimeType } })

const buildViewFilters = () => [
    {
        action: [actionOf(VIEW_ACTION)],
        category: [actionOf(DEFAULT_CATEGORY), actionOf(BROWSABLE_CATEGORY)],
        data: [
            ...MARKDOWN_MIME_TYPES.map((mimeType) => ({
                $: {
                    'android:scheme': CONTENT_SCHEME,
                    'android:host': ANY_HOST,
                    'android:mimeType': mimeType
                }
            })),
            {
                $: {
                    'android:scheme': CONTENT_SCHEME,
                    'android:host': ANY_HOST,
                    'android:mimeType': ANY_MIME_TYPE,
                    'android:pathPattern': MARKDOWN_PATH_PATTERN
                }
            }
        ]
    },
    {
        action: [actionOf(VIEW_ACTION)],
        category: [actionOf(DEFAULT_CATEGORY)],
        data: MARKDOWN_MIME_TYPES.map(mimeData)
    }
]

const withMarkdownIntent = (config) => {
    const withAndroid = withAndroidManifest(config, (modConfig) => {
        const mainActivity = AndroidConfig.Manifest.getMainActivityOrThrow(modConfig.modResults)

        mainActivity['intent-filter'] = [...(mainActivity['intent-filter'] || []), ...buildViewFilters()]

        return modConfig
    })

    return withInfoPlist(withAndroid, (modConfig) => {
        modConfig.modResults.CFBundleDocumentTypes = [
            ...(modConfig.modResults.CFBundleDocumentTypes || []),
            {
                CFBundleTypeName: MARKDOWN_DOCUMENT,
                CFBundleTypeRole: EDITOR_ROLE,
                LSHandlerRank: ALTERNATE_RANK,
                LSItemContentTypes: [MARKDOWN_UTI]
            }
        ]

        modConfig.modResults.UTImportedTypeDeclarations = [
            ...(modConfig.modResults.UTImportedTypeDeclarations || []),
            {
                UTTypeIdentifier: MARKDOWN_UTI,
                UTTypeDescription: MARKDOWN_DOCUMENT,
                UTTypeConformsTo: [PLAIN_TEXT_UTI],
                UTTypeTagSpecification: {
                    'public.filename-extension': MARKDOWN_EXTENSIONS
                }
            }
        ]

        return modConfig
    })
}

module.exports = withMarkdownIntent
module.exports.buildViewFilters = buildViewFilters
