import { DEFAULT_ATTACHMENT_FOLDER } from '@/shared/constants/attachments'

export const NEW_FILE_LOCATIONS = {
    ROOT: 'root',
    CURRENT: 'current',
    FOLDER: 'folder'
}

export const ATTACHMENT_PATHS = {
    ROOT: '/',
    SAME_FOLDER: './'
}

export const DEFAULT_REPOSITORY_SETTINGS = {
    newFileLocation: NEW_FILE_LOCATIONS.ROOT,
    newFileFolderPath: '',
    attachmentFolderPath: DEFAULT_ATTACHMENT_FOLDER,
    useMarkdownLinks: false,
    alwaysUpdateLinks: false
}
