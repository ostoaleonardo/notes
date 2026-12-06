import { ROOT_FOLDER_PATH, findFolder } from '@/shared/utils/folder-paths'
export const getVersionLocation = (folders, folderPath) => {
    const folder = findFolder(folders, folderPath)
    if (!folder) return null

    return {
        repositoryId: folder.repositoryId,
        rootUri: findFolder(folders, ROOT_FOLDER_PATH)?.uri ?? folder.uri,
        folderUri: folder.uri,
        folderPath
    }
}
