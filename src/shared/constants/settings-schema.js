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
import { DEFAULT_NOTE_SORT, NOTE_SORT_LABELS } from '@/shared/constants/note-sort'
import { DEFAULT_PDF_EMBED_MODE, PDF_EMBED_MODES } from '@/shared/constants/pdf-embed'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { STARTUP_BEHAVIORS } from '@/shared/constants/startup-behavior'
import { STATE_FILES } from '@/shared/constants/repository-state'
import { DEFAULT_TAG_SORT, TAG_SORT_LABELS } from '@/shared/constants/tags'
import { FREE_ACCENT, THEME_MODES } from '@/shared/constants/theme-options'

const BOOLEAN_VALUES = [true, false]

const define = (file, field, values, defaultValue) => ({ file, field, values, defaultValue })

const editorSettings = Object.fromEntries(
    EDITOR_DISPLAY_OPTIONS.map(({ settingKey, name, options, defaultValue }) => [
        settingKey,
        define(STATE_FILES.APP, name, options ? Object.keys(options) : BOOLEAN_VALUES, defaultValue)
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
        STATE_FILES.APP,
        'startupBehavior',
        Object.values(STARTUP_BEHAVIORS),
        STARTUP_BEHAVIORS.LAST_OPENED
    ),
    [SETTING_KEYS.DELETE_BEHAVIOR]: define(
        STATE_FILES.APP,
        'deleteBehavior',
        Object.values(DELETE_BEHAVIORS),
        DEFAULT_DELETE_BEHAVIOR
    ),
    ...editorSettings,
    [SETTING_KEYS.PDF_EMBED]: define(
        STATE_FILES.APP,
        'pdfEmbed',
        Object.values(PDF_EMBED_MODES),
        DEFAULT_PDF_EMBED_MODE
    ),
    [SETTING_KEYS.SHOW_NOTE_PROPERTIES]: define(
        STATE_FILES.APP,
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
    [SETTING_KEYS.TAG_SORT]: define(
        STATE_FILES.WORKSPACE,
        'tagSort',
        Object.keys(TAG_SORT_LABELS),
        DEFAULT_TAG_SORT
    ),
    [SETTING_KEYS.SEARCH_SORT]: define(
        STATE_FILES.WORKSPACE,
        'searchSort',
        Object.keys(NOTE_SORT_LABELS),
        DEFAULT_NOTE_SORT
    ),
    [SETTING_KEYS.SEARCH_MATCH_CASE]: define(
        STATE_FILES.WORKSPACE,
        'searchMatchCase',
        BOOLEAN_VALUES,
        false
    ),
    [SETTING_KEYS.SEARCH_MORE_CONTEXT]: define(
        STATE_FILES.WORKSPACE,
        'searchMoreContext',
        BOOLEAN_VALUES,
        false
    )
}

export const SETTINGS_FILES = [
    STATE_FILES.APPEARANCE,
    STATE_FILES.APP,
    STATE_FILES.FILE_RECOVERY,
    STATE_FILES.WORKSPACE
]
