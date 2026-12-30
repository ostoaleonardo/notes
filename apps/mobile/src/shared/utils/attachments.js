import { repositoryEngine } from '@/shared/utils/repository-engine'

export const sanitizeFolderName = (name) => repositoryEngine.sanitizeAttachmentFolder(name || '')

export const decodeAttachmentPath = (path) => repositoryEngine.decodeAttachmentPath(path)

export const encodeAttachmentPath = ({ location, folderName }) => (
    repositoryEngine.encodeAttachmentPath(location, folderName || '')
)

export const resolveAttachmentTarget = ({ location, folderName }, noteFolderPath) => (
    repositoryEngine.resolveAttachmentTarget(location, folderName, noteFolderPath)
)

export const findFileByTarget = (files, target) => files[
    repositoryEngine.findAttachmentIndex(
        files.map(({ folder }) => folder),
        files.map(({ filename }) => filename),
        target
    )
]
