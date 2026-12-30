import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { defaultOf } from '@notes/shared/constants/state-schema-values'

export const ATTACHMENT_LOCATIONS = {
    REPOSITORY: 'repository',
    SAME_FOLDER: 'same',
    SUBFOLDER: 'subfolder',
    FOLDER: 'folder'
}

export const DEFAULT_ATTACHMENT_FOLDER = defaultOf(
    STATE_FILES.REPOSITORY,
    'attachmentFolderPath'
)
export const ATTACHMENT_FOLDER_LOCATIONS = [
    ATTACHMENT_LOCATIONS.SUBFOLDER,
    ATTACHMENT_LOCATIONS.FOLDER
]
