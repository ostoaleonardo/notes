import { findFolder } from '@/shared/utils/folder-paths'

export const getVersionLocation = (folders, folderPath) => {
    const folder = findFolder(folders, folderPath)
    if (!folder) return null

    return {
        repositoryId: folder.repositoryId,
        rootPath: folder.rootPath,
        folderPath
    }
}
