import { PATH_SEPARATOR } from '@/shared/constants/file-storage'
import { folderPathOf } from '@/shared/utils/folder-ids'

export const joinPath = (folderPath, filename) => (
    folderPath ? `${folderPath}${PATH_SEPARATOR}${filename}` : filename
)

export const splitPath = (path) => {
    const index = path.lastIndexOf(PATH_SEPARATOR)
    if (index === -1) return { folderPath: '', filename: path }

    return {
        folderPath: path.slice(0, index),
        filename: path.slice(index + PATH_SEPARATOR.length)
    }
}

export const buildNotePath = (folderId, filename) => joinPath(folderPathOf(folderId), filename)

export const getFolderPathByNote = (notes) => (
    new Map(notes.map((note) => [note.path, splitPath(note.path).folderPath]))
)
