import { EDITOR_DISPLAY_OPTIONS } from '@/shared/constants/editor-display'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

const define = (file, field) => ({ file, field })

const editorSettings = Object.fromEntries(
    EDITOR_DISPLAY_OPTIONS.map(({ settingKey, name }) => [
        settingKey,
        define(STATE_FILES.REPOSITORY, name)
    ])
)

export const SETTINGS = {
    [SETTING_KEYS.THEME]: define(STATE_FILES.APPEARANCE, 'theme'),
    [SETTING_KEYS.ACCENT]: define(STATE_FILES.APPEARANCE, 'accent'),
    [SETTING_KEYS.HEADING_FONT]: define(STATE_FILES.APPEARANCE, 'headingFont'),
    [SETTING_KEYS.STARTUP_BEHAVIOR]: define(STATE_FILES.REPOSITORY, 'startupBehavior'),
    [SETTING_KEYS.DELETE_BEHAVIOR]: define(STATE_FILES.REPOSITORY, 'deleteBehavior'),
    ...editorSettings,
    [SETTING_KEYS.PDF_EMBED]: define(STATE_FILES.REPOSITORY, 'pdfEmbed'),
    [SETTING_KEYS.SHOW_NOTE_PROPERTIES]: define(STATE_FILES.REPOSITORY, 'showProperties'),
    [SETTING_KEYS.HISTORY_INTERVAL]: define(STATE_FILES.FILE_RECOVERY, 'interval'),
    [SETTING_KEYS.HISTORY_RETENTION]: define(STATE_FILES.FILE_RECOVERY, 'retention'),
    [SETTING_KEYS.HISTORY_MAX_VERSIONS]: define(STATE_FILES.FILE_RECOVERY, 'maxVersions'),
    [SETTING_KEYS.NEW_FILE_LOCATION]: define(STATE_FILES.REPOSITORY, 'newFileLocation'),
    [SETTING_KEYS.NEW_FILE_FOLDER_PATH]: define(STATE_FILES.REPOSITORY, 'newFileFolderPath'),
    [SETTING_KEYS.ATTACHMENT_FOLDER_PATH]: define(STATE_FILES.REPOSITORY, 'attachmentFolderPath'),
    [SETTING_KEYS.USE_MARKDOWN_LINKS]: define(STATE_FILES.REPOSITORY, 'useMarkdownLinks'),
    [SETTING_KEYS.ALWAYS_UPDATE_LINKS]: define(STATE_FILES.REPOSITORY, 'alwaysUpdateLinks'),
    [SETTING_KEYS.TEMPLATE_DATE_FORMAT]: define(STATE_FILES.REPOSITORY, 'templateDateFormat'),
    [SETTING_KEYS.TEMPLATE_TIME_FORMAT]: define(STATE_FILES.REPOSITORY, 'templateTimeFormat')
}

export const SETTINGS_FILES = [
    STATE_FILES.APPEARANCE,
    STATE_FILES.REPOSITORY,
    STATE_FILES.FILE_RECOVERY
]
