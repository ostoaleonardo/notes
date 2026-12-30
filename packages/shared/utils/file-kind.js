import { FILE_KIND_BY_EXTENSION } from '@notes/shared/constants/file-types'

const getFileExtension = (filename) => (
    filename.slice(filename.lastIndexOf('.') + 1).toLowerCase()
)

export const getFileKind = (filename) => (
    filename.includes('.') ? FILE_KIND_BY_EXTENSION[getFileExtension(filename)] ?? null : null
)
