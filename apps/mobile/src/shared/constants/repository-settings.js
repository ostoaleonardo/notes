import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export const NEW_FILE_LOCATIONS = {
    ROOT: 'root',
    CURRENT: 'current',
    FOLDER: 'folder'
}

export const REPOSITORY_SETTING_KEYS = {
    newFileLocation: SETTING_KEYS.NEW_FILE_LOCATION,
    newFileFolderPath: SETTING_KEYS.NEW_FILE_FOLDER_PATH,
    attachmentFolderPath: SETTING_KEYS.ATTACHMENT_FOLDER_PATH,
    useMarkdownLinks: SETTING_KEYS.USE_MARKDOWN_LINKS,
    alwaysUpdateLinks: SETTING_KEYS.ALWAYS_UPDATE_LINKS,
    templateDateFormat: SETTING_KEYS.TEMPLATE_DATE_FORMAT,
    templateTimeFormat: SETTING_KEYS.TEMPLATE_TIME_FORMAT
}
