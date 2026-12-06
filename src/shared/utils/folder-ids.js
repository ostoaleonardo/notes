import { randomUUID } from 'expo-crypto'

import { PATH_SEPARATOR } from '@/shared/constants/file-storage'

export const buildFolderId = (parentId, name) => (
    parentId ? `${parentId}${PATH_SEPARATOR}${name}` : randomUUID()
)

export const folderPathOf = (id) => {
    const index = id.indexOf(PATH_SEPARATOR)
    return index === -1 ? '' : id.slice(index + PATH_SEPARATOR.length)
}

export const repositoryIdOf = (id) => {
    const index = id.indexOf(PATH_SEPARATOR)
    return index === -1 ? id : id.slice(0, index)
}

export const folderIdOf = (repositoryId, path) => (
    path ? `${repositoryId}${PATH_SEPARATOR}${path}` : repositoryId
)

export const reidentifyFolders = (folders, oldId, newId) => {
    const prefix = oldId + PATH_SEPARATOR
    const remap = (id) => (
        id === oldId || id.startsWith(prefix) ? newId + id.slice(oldId.length) : id
    )

    return folders.map((folder) => ({
        ...folder,
        id: remap(folder.id),
        parentId: folder.parentId ? remap(folder.parentId) : folder.parentId
    }))
}

export const findFolderIdByPath = (tree, path) => {
    const rootId = tree[0]?.id
    if (!rootId) return undefined

    const id = path ? `${rootId}${PATH_SEPARATOR}${path}` : rootId
    return tree.some((folder) => folder.id === id) ? id : undefined
}

export const normalizeFolderIds = (folders) => {
    const childrenByParent = new Map()

    folders.filter((folder) => folder.parentId).forEach((folder) => {
        childrenByParent.set(folder.parentId, [...(childrenByParent.get(folder.parentId) || []), folder])
    })

    const normalized = []

    const visit = (folder, parentId) => {
        const id = parentId ? `${parentId}${PATH_SEPARATOR}${folder.alias}` : folder.id
        normalized.push({ ...folder, id, parentId: parentId ?? folder.parentId })
        childrenByParent.get(folder.id)?.forEach((child) => visit(child, id))
    }

    folders.filter((folder) => !folder.parentId).forEach((root) => visit(root, null))

    return normalized.every((folder, index) => folder.id === folders[index]?.id)
        && normalized.length === folders.length
        ? folders
        : normalized
}
