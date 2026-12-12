import { ACCENT_COLORS } from '@/shared/constants/themes'
import { DEFAULT_DELETE_BEHAVIOR, DELETE_BEHAVIORS } from '@/shared/constants/delete-behavior'
import { EDITOR_DISPLAY_OPTIONS } from '@/shared/constants/editor-display'
import { DEFAULT_HEADING_FONT, HEADING_FONT_KEYS } from '@/shared/constants/heading-fonts'
import {
    DEFAULT_HISTORY_INTERVAL,
    DEFAULT_HISTORY_MAX_VERSIONS,
    DEFAULT_HISTORY_RETENTION,
    HISTORY_INTERVAL_MINUTES,
    HISTORY_MAX_VERSIONS,
    HISTORY_RETENTION_DAYS
} from '@/shared/constants/history-settings'
import { DEFAULT_PDF_EMBED_MODE, PDF_EMBED_MODES } from '@/shared/constants/pdf-embed'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { DEFAULT_REPOSITORY_SETTINGS, NEW_FILE_LOCATIONS } from '@/shared/constants/repository-settings'
import { STARTUP_BEHAVIORS } from '@/shared/constants/startup-behavior'
import { STATE_FILES } from '@/shared/constants/repository-state'
import { FREE_ACCENT, THEME_MODES } from '@/shared/constants/theme-options'

const BOOLEAN_VALUES = [true, false]

const isString = (value) => typeof value === 'string'

const define = (file, field, values, defaultValue) => ({ file, field, values, defaultValue })

const optionValues = (options, numeric) => {
    if (!options) return BOOLEAN_VALUES

    const keys = Object.keys(options)

    return numeric ? keys.map(Number) : keys
}

const editorSettings = Object.fromEntries(
    EDITOR_DISPLAY_OPTIONS.map(({ settingKey, name, options, numeric, defaultValue }) => [
        settingKey,
        define(STATE_FILES.REPOSITORY, name, optionValues(options, numeric), defaultValue)
    ])
)

export const SETTINGS = {
    [SETTING_KEYS.THEME]: define(
        STATE_FILES.APPEARANCE,
        'theme',
        Object.values(THEME_MODES),
        THEME_MODES.SYSTEM
    ),
    [SETTING_KEYS.ACCENT]: define(
        STATE_FILES.APPEARANCE,
        'accent',
        Object.keys(ACCENT_COLORS),
        FREE_ACCENT
    ),
    [SETTING_KEYS.HEADING_FONT]: define(
        STATE_FILES.APPEARANCE,
        'headingFont',
        Object.values(HEADING_FONT_KEYS),
        DEFAULT_HEADING_FONT
    ),
    [SETTING_KEYS.STARTUP_BEHAVIOR]: define(
        STATE_FILES.REPOSITORY,
        'startupBehavior',
        Object.values(STARTUP_BEHAVIORS),
        STARTUP_BEHAVIORS.LAST_OPENED
    ),
    [SETTING_KEYS.DELETE_BEHAVIOR]: define(
        STATE_FILES.REPOSITORY,
        'deleteBehavior',
        Object.values(DELETE_BEHAVIORS),
        DEFAULT_DELETE_BEHAVIOR
    ),
    ...editorSettings,
    [SETTING_KEYS.PDF_EMBED]: define(
        STATE_FILES.REPOSITORY,
        'pdfEmbed',
        Object.values(PDF_EMBED_MODES),
        DEFAULT_PDF_EMBED_MODE
    ),
    [SETTING_KEYS.SHOW_NOTE_PROPERTIES]: define(
        STATE_FILES.REPOSITORY,
        'showProperties',
        BOOLEAN_VALUES,
        true
    ),
    [SETTING_KEYS.HISTORY_INTERVAL]: define(
        STATE_FILES.FILE_RECOVERY,
        'interval',
        HISTORY_INTERVAL_MINUTES,
        DEFAULT_HISTORY_INTERVAL
    ),
    [SETTING_KEYS.HISTORY_RETENTION]: define(
        STATE_FILES.FILE_RECOVERY,
        'retention',
        HISTORY_RETENTION_DAYS,
        DEFAULT_HISTORY_RETENTION
    ),
    [SETTING_KEYS.HISTORY_MAX_VERSIONS]: define(
        STATE_FILES.FILE_RECOVERY,
        'maxVersions',
        HISTORY_MAX_VERSIONS,
        DEFAULT_HISTORY_MAX_VERSIONS
    ),
    [SETTING_KEYS.NEW_FILE_LOCATION]: define(
        STATE_FILES.REPOSITORY,
        'newFileLocation',
        Object.values(NEW_FILE_LOCATIONS),
        DEFAULT_REPOSITORY_SETTINGS.newFileLocation
    ),
    [SETTING_KEYS.NEW_FILE_FOLDER_PATH]: define(
        STATE_FILES.REPOSITORY,
        'newFileFolderPath',
        isString,
        DEFAULT_REPOSITORY_SETTINGS.newFileFolderPath
    ),
    [SETTING_KEYS.ATTACHMENT_FOLDER_PATH]: define(
        STATE_FILES.REPOSITORY,
        'attachmentFolderPath',
        isString,
        DEFAULT_REPOSITORY_SETTINGS.attachmentFolderPath
    ),
    [SETTING_KEYS.USE_MARKDOWN_LINKS]: define(
        STATE_FILES.REPOSITORY,
        'useMarkdownLinks',
        BOOLEAN_VALUES,
        DEFAULT_REPOSITORY_SETTINGS.useMarkdownLinks
    ),
    [SETTING_KEYS.ALWAYS_UPDATE_LINKS]: define(
        STATE_FILES.REPOSITORY,
        'alwaysUpdateLinks',
        BOOLEAN_VALUES,
        DEFAULT_REPOSITORY_SETTINGS.alwaysUpdateLinks
    ),
    [SETTING_KEYS.TEMPLATE_DATE_FORMAT]: define(
        STATE_FILES.REPOSITORY,
        'templateDateFormat',
        isString,
        DEFAULT_REPOSITORY_SETTINGS.templateDateFormat
    ),
    [SETTING_KEYS.TEMPLATE_TIME_FORMAT]: define(
        STATE_FILES.REPOSITORY,
        'templateTimeFormat',
        isString,
        DEFAULT_REPOSITORY_SETTINGS.templateTimeFormat
    )
}

export const SETTINGS_FILES = [
    STATE_FILES.APPEARANCE,
    STATE_FILES.REPOSITORY,
    STATE_FILES.FILE_RECOVERY
]
