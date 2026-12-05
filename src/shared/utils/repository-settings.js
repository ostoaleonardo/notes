import { DEFAULT_REPOSITORY_SETTINGS } from '@/shared/constants/repository-settings'

const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

const stringOr = (value, fallback) => (typeof value === 'string' ? value : fallback)

export const parseRepositorySettings = (data) => {
    const {
        newFileLocation,
        newFileFolderPath,
        attachmentFolderPath,
        useMarkdownLinks,
        alwaysUpdateLinks,
        ...rest
    } = isPlainObject(data) ? data : {}

    return {
        newFileLocation: stringOr(
            newFileLocation,
            DEFAULT_REPOSITORY_SETTINGS.newFileLocation
        ),
        newFileFolderPath: stringOr(
            newFileFolderPath,
            DEFAULT_REPOSITORY_SETTINGS.newFileFolderPath
        ),
        attachmentFolderPath: stringOr(
            attachmentFolderPath,
            DEFAULT_REPOSITORY_SETTINGS.attachmentFolderPath
        ),
        useMarkdownLinks: useMarkdownLinks === true,
        alwaysUpdateLinks: alwaysUpdateLinks === true,
        rest
    }
}

export const serializeRepositorySettings = ({ rest, ...settings }) => ({ ...rest, ...settings })

export const isSameRepositorySettings = (first, second) => (
    first.newFileLocation === second.newFileLocation
    && first.newFileFolderPath === second.newFileFolderPath
    && first.attachmentFolderPath === second.attachmentFolderPath
    && first.useMarkdownLinks === second.useMarkdownLinks
    && first.alwaysUpdateLinks === second.alwaysUpdateLinks
)
