const fs = require('fs')
const path = require('path')
const {
    AndroidConfig,
    withAndroidManifest,
    withAppBuildGradle,
    withDangerousMod,
    withProjectBuildGradle
} = require('expo/config-plugins')

const KOTLIN_DIR = path.join(__dirname, 'native-widgets', 'kotlin')
const WIDGET_INFO_DIR = path.join(__dirname, 'native-widgets', 'xml')
const ICONS_DIR = path.join('src', 'icons', 'xml')
const FONTS_DIR = path.join('assets', 'fonts')
const TRANSLATIONS_DIR = path.join('src', 'translations')
const MAIN_DIR = 'app/src/main'
const RES_DIRECTORIES = ['xml', 'drawable', 'font']

const DEFAULT_LANGUAGE = 'en'
const DEFAULT_VALUES_DIR = 'values'
const WIDGET_STRINGS_SECTION = 'widget_picker'
const WIDGET_STRINGS_FILE = 'native_widgets.xml'
const PREVIEW_STRINGS = ['preview_note_title', 'preview_note_extract']

const TINT_ATTRIBUTE = /\s*android:tint="[^"]*"/
const PACKAGE_PLACEHOLDER = /__PACKAGE__/g
const NAME_PLACEHOLDER = /\{name\}/g
const VALUE_PLACEHOLDER = '{value}'
const STRINGS_PLACEHOLDER = '{strings}'
const PLUGIN_PLACEHOLDER = /\{plugin\}/g
const DEPENDENCY_PLACEHOLDER = '{dependency}'

const RESOURCE_NAMES = {
    label: 'widget_{name}_label',
    description: 'widget_{name}_description',
    preview: 'widget_{name}',
    info: '{name}_widget_info',
    receiver: '.{name}WidgetReceiver',
    values: 'values-{name}'
}

const STRINGS_TEMPLATE = `<?xml version="1.0" encoding="utf-8"?>
<resources>
{strings}
</resources>
`
const STRING_TEMPLATE = '    <string name="{name}">{value}</string>'

const APPWIDGET_UPDATE_ACTION = 'android.appwidget.action.APPWIDGET_UPDATE'
const APPWIDGET_PROVIDER_META = 'android.appwidget.provider'
const BRIDGE_RECEIVER = '.BridgeProvider'
const SYNC_PROVIDER = '.WidgetsSyncProvider'
const SYNC_AUTHORITY = '${applicationId}.widgets-sync'

const COMPOSE_PLUGIN = 'org.jetbrains.kotlin.plugin.compose'
const GLANCE_DEPENDENCY = 'androidx.glance:glance-appwidget:1.2.0'

const PROJECT_GRADLE_EDITS = [
    {
        pattern: /(classpath\(kotlinVersion[^\n]*\n)/,
        replacement: '$1    classpath("{plugin}:{plugin}.gradle.plugin:$kotlinVersion")\n'
    }
]

const APP_GRADLE_EDITS = [
    {
        pattern: /apply plugin: "com.android.application"\n/,
        replacement: 'apply plugin: "com.android.application"\napply plugin: "{plugin}"\n'
    },
    {
        pattern: /android \{\n/,
        replacement: 'android {\n    buildFeatures {\n        compose true\n    }\n'
    },
    {
        pattern: /dependencies \{\n/,
        replacement: 'dependencies {\n    implementation "{dependency}"\n'
    }
]

const toSnakeCase = (name) => name.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()

const resourceName = (template, name) => template.replace(NAME_PLACEHOLDER, name)

const escapeAndroidString = (value) => value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/'/g, "\\'")

const buildStringLine = ([name, value]) => (
    resourceName(STRING_TEMPLATE, name).replace(VALUE_PLACEHOLDER, escapeAndroidString(value))
)

const buildStringsXml = (strings) => (
    STRINGS_TEMPLATE.replace(STRINGS_PLACEHOLDER, Object.entries(strings).map(buildStringLine).join('\n'))
)

const collectWidgetStrings = (widgets, section = {}) => {
    const strings = {}

    widgets.forEach((widget) => {
        const snake = toSnakeCase(widget)
        const texts = section[snake] || {}

        if (texts.label) strings[resourceName(RESOURCE_NAMES.label, snake)] = texts.label
        if (texts.description) strings[resourceName(RESOURCE_NAMES.description, snake)] = texts.description
    })
    PREVIEW_STRINGS.forEach((key) => {
        if (section[key]) strings[resourceName(RESOURCE_NAMES.preview, key)] = section[key]
    })

    return strings
}

const writeWidgetStrings = (projectRoot, main, widgets) => {
    const directory = path.join(projectRoot, TRANSLATIONS_DIR)

    fs.readdirSync(directory).filter((file) => file.endsWith('.json')).forEach((file) => {
        const language = path.basename(file, '.json')
        const translations = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'))
        const strings = collectWidgetStrings(widgets, translations[WIDGET_STRINGS_SECTION])
        const valuesDir = language === DEFAULT_LANGUAGE
            ? DEFAULT_VALUES_DIR
            : resourceName(RESOURCE_NAMES.values, language)
        const values = path.join(main, 'res', valuesDir)

        fs.mkdirSync(values, { recursive: true })
        fs.writeFileSync(path.join(values, WIDGET_STRINGS_FILE), buildStringsXml(strings))
    })
}

const copyDirectory = (source, target, transform = (content) => content) => {
    fs.readdirSync(source).forEach((file) => {
        const content = fs.readFileSync(path.join(source, file), 'utf8')
        fs.writeFileSync(path.join(target, file), transform(content))
    })
}

const withNativeWidgetFiles = (config, { widgets, icons, fonts }) => withDangerousMod(config, [
    'android',
    (modConfig) => {
        const androidPackage = AndroidConfig.Package.getPackage(modConfig)
        const { projectRoot, platformProjectRoot } = modConfig.modRequest
        const main = path.join(platformProjectRoot, MAIN_DIR)
        const sourceDirectory = path.join(main, 'java', ...androidPackage.split('.'))

        RES_DIRECTORIES.forEach((directory) => {
            fs.mkdirSync(path.join(main, 'res', directory), { recursive: true })
        })
        fs.mkdirSync(sourceDirectory, { recursive: true })

        copyDirectory(
            KOTLIN_DIR,
            sourceDirectory,
            (source) => source.replace(PACKAGE_PLACEHOLDER, androidPackage)
        )
        copyDirectory(WIDGET_INFO_DIR, path.join(main, 'res', 'xml'))
        writeWidgetStrings(projectRoot, main, widgets)

        Object.entries(icons).forEach(([drawable, source]) => {
            const xml = fs.readFileSync(path.join(projectRoot, ICONS_DIR, `${source}.xml`), 'utf8')
            fs.writeFileSync(
                path.join(main, 'res', 'drawable', `${drawable}.xml`),
                xml.replace(TINT_ATTRIBUTE, '')
            )
        })

        Object.entries(fonts).forEach(([resource, source]) => {
            fs.copyFileSync(
                path.join(projectRoot, FONTS_DIR, source),
                path.join(main, 'res', 'font', `${resource}.ttf`)
            )
        })

        return modConfig
    }
])

const withNativeWidgetManifest = (config, { widgets }) => withAndroidManifest(config, (modConfig) => {
    const application = modConfig.modResults.manifest.application[0]
    const receiverNames = widgets.map((widget) => resourceName(RESOURCE_NAMES.receiver, widget))

    application.receiver = (application.receiver || []).filter(
        (receiver) => !receiverNames.includes(receiver.$['android:name'])
    )
    application.receiver.forEach((receiver) => {
        if (receiver.$['android:name'] === BRIDGE_RECEIVER) receiver.$['android:enabled'] = 'false'
    })

    widgets.forEach((widget) => {
        const snake = toSnakeCase(widget)

        application.receiver.push({
            $: {
                'android:name': resourceName(RESOURCE_NAMES.receiver, widget),
                'android:exported': 'true',
                'android:label': `@string/${resourceName(RESOURCE_NAMES.label, snake)}`
            },
            'intent-filter': [{
                action: [{ $: { 'android:name': APPWIDGET_UPDATE_ACTION } }]
            }],
            'meta-data': [{
                $: {
                    'android:name': APPWIDGET_PROVIDER_META,
                    'android:resource': `@xml/${resourceName(RESOURCE_NAMES.info, snake)}`
                }
            }]
        })
    })

    application.provider = (application.provider || []).filter(
        (provider) => provider.$['android:name'] !== SYNC_PROVIDER
    )
    application.provider.push({
        $: {
            'android:name': SYNC_PROVIDER,
            'android:authorities': SYNC_AUTHORITY,
            'android:exported': 'false'
        }
    })

    return modConfig
})

const fillGradle = (replacement) => replacement
    .replace(PLUGIN_PLACEHOLDER, COMPOSE_PLUGIN)
    .replace(DEPENDENCY_PLACEHOLDER, GLANCE_DEPENDENCY)

const applyGradleEdits = (contents, edits) => (
    contents.includes(COMPOSE_PLUGIN)
        ? contents
        : edits.reduce(
            (text, { pattern, replacement }) => text.replace(pattern, fillGradle(replacement)),
            contents
        )
)

const withComposeGradle = (config) => {
    const withProject = withProjectBuildGradle(config, (modConfig) => {
        modConfig.modResults.contents = applyGradleEdits(modConfig.modResults.contents, PROJECT_GRADLE_EDITS)

        return modConfig
    })

    return withAppBuildGradle(withProject, (modConfig) => {
        modConfig.modResults.contents = applyGradleEdits(modConfig.modResults.contents, APP_GRADLE_EDITS)

        return modConfig
    })
}

const withNativeWidgets = (config, options) => (
    withComposeGradle(withNativeWidgetManifest(withNativeWidgetFiles(config, options), options))
)

module.exports = withNativeWidgets
