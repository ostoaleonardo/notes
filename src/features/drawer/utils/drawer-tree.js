import { sortNotes } from '@/shared/utils/note-sort'

import { DRAWER_ITEM_TYPES } from '@/shared/constants/drawer-views'

const createNode = (folder, notes, sort, subfolders) => {
    let sorted = null

    return {
        folder,
        subfolders,
        get notes() {
            sorted ??= sortNotes(notes, sort)
            return sorted
        }
    }
}

export const buildFolderTree = (flatList, notesByFolder, sort, parentPath = null) => (
    flatList
        .filter((folder) => folder.parentPath === parentPath)
        .map((folder) => createNode(
            folder,
            notesByFolder.get(folder.path) || [],
            sort,
            buildFolderTree(flatList, notesByFolder, sort, folder.path)
        ))
)

export const findFolderNode = (tree, folderPath) => {
    for (const node of tree) {
        if (node.folder.path === folderPath) return node

        const found = findFolderNode(node.subfolders, folderPath)
        if (found) return found
    }

    return null
}

export const resolveLevel = (tree, folderPath) => findFolderNode(tree, folderPath) || tree[0] || null

export const buildLevelRows = ({ folder, notes, subfolders }) => [
    ...(folder.parentPath === null ? [] : [{
        type: DRAWER_ITEM_TYPES.LEVEL,
        id: 'level:' + folder.path,
        folder
    }]),
    ...subfolders.map((node) => ({
        type: DRAWER_ITEM_TYPES.REPOSITORY,
        id: 'folder:' + node.folder.path,
        folder: node.folder
    })),
    ...notes.map((note) => ({
        type: DRAWER_ITEM_TYPES.NOTE,
        id: 'note:' + note.path,
        note
    }))
]
