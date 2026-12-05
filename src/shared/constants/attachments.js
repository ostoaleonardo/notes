export const ATTACHMENT_LOCATIONS = {
    REPOSITORY: 'repository',
    SAME_FOLDER: 'same',
    SUBFOLDER: 'subfolder',
    FOLDER: 'folder'
}

export const DEFAULT_ATTACHMENT_FOLDER = 'files'
export const INVALID_FOLDER_NAME_PATTERN = /[\\/:*?"<>|]/g
export const ATTACHMENT_FOLDER_LOCATIONS = [
    ATTACHMENT_LOCATIONS.SUBFOLDER,
    ATTACHMENT_LOCATIONS.FOLDER
]
