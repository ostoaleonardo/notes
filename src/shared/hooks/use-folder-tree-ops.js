import { useCallback } from 'react'
import { buildFolderId } from '@/shared/utils/folder-ids'
import { getDefaultTemplates } from '@/shared/utils/default-templates'

const discoverFolderTree = async (directory, parentId, deps) => {
    const subdirectories = await deps.scanSubdirectories(directory.uri)

    const discovered = await Promise.all(subdirectories.map(async (subdirectory) => {
        const entry = deps.buildFolder(subdirectory, parentId, false)
        return [entry, ...await discoverFolderTree(subdirectory, entry.id, deps)]
    }))

    return discovered.flat()
}

const relinkFolderTree = async (folder, deps) => {
    let diskChildren

    try {
        diskChildren = await deps.scanSubdirectories(folder.uri)
    } catch {
        diskChildren = []
    }

    const trackedChildren = deps.folders.filter((r) => r.parentId === folder.id)
    const diskByName = new Map(diskChildren.map((d) => [d.name, d]))

    const relinked = await Promise.all(trackedChildren.map(async (child) => {
        const disk = diskByName.get(child.alias)
        if (!disk) return []

        const relinkedChild = { ...child, uri: disk.uri }
        return [relinkedChild, ...await relinkFolderTree(relinkedChild, deps)]
    }))

    return relinked.flat()
}

export function useFolderTreeOps({ folders, fileStorage }) {
    const {
        fileExists,
        scanSubdirectories,
        writeNoteFile,
        getOrCreateTemplatesFolder
    } = fileStorage

    const seedTemplates = useCallback((templatesUri) => {
        getDefaultTemplates().forEach(({ filename, content }) => {
            if (!fileExists(templatesUri, filename)) writeNoteFile(templatesUri, filename, content)
        })
    }, [fileExists, writeNoteFile])

    const buildFolder = useCallback((
        directory,
        parentId = null,
        seedTemplatesFolder = true
    ) => {
        let templatesUri = null

        if (seedTemplatesFolder) {
            const templatesDirectory = getOrCreateTemplatesFolder(directory.uri)
            seedTemplates(templatesDirectory.uri)
            templatesUri = templatesDirectory.uri
        }

        return {
            id: buildFolderId(parentId, directory.name),
            uri: directory.uri,
            alias: directory.name,
            createdAt: Date.now(),
            templatesUri,
            parentId
        }
    }, [getOrCreateTemplatesFolder, seedTemplates])

    const discoverSubfolders = useCallback(
        (directory, parentId) => discoverFolderTree(directory, parentId, { scanSubdirectories, buildFolder }),
        [scanSubdirectories, buildFolder]
    )

    const relinkUris = useCallback(
        (folder) => relinkFolderTree(folder, { scanSubdirectories, folders }),
        [scanSubdirectories, folders]
    )

    return {
        seedTemplates,
        buildFolder,
        discoverSubfolders,
        relinkUris
    }
}
