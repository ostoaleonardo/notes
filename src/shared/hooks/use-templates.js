import { useCallback } from 'react'
import { File } from 'expo-file-system'

import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'
import { getUniqueFilename, sanitizeFilename, stripNoteExtension } from '@/shared/utils/note-filename'
import { joinPath } from '@/shared/utils/note-path'
import { joinTemplatePath, splitTemplatePath, templatesFolderOf } from '@/shared/utils/template-path'
import { notifyTemplatesChanged } from '@/shared/utils/templates-events'

import { TEMPLATE_FILE_EXTENSION_PATTERN } from '@/shared/constants/markdown-patterns'

const collectTemplateTree = async (rootUri, dir, withContent, deps) => {
    const folderPath = templatesFolderOf(dir)
    const files = await deps.scanMarkdownFiles(rootUri, folderPath)
    const contents = withContent
        ? await deps.readNotes(rootUri, files.map((file) => joinPath(folderPath, file.name)))
        : []

    const own = files.map((file, index) => ({
        filename: joinTemplatePath(dir, file.name),
        name: stripNoteExtension(file.name),
        folder: dir,
        content: contents[index] ?? ''
    }))

    const nested = await Promise.all((await deps.scanSubdirectories(rootUri, folderPath)).map((directory) => (
        collectTemplateTree(rootUri, joinTemplatePath(dir, directory.name), withContent, deps)
    )))

    return [...own, ...nested.flat()]
}

const collectTemplateFolders = async (rootUri, dir, scanSubdirectories) => {
    const nested = await Promise.all((await scanSubdirectories(rootUri, templatesFolderOf(dir))).map(async (directory) => {
        const path = joinTemplatePath(dir, directory.name)
        return [path, ...await collectTemplateFolders(rootUri, path, scanSubdirectories)]
    }))

    return nested.flat()
}

export function useTemplates() {
    const { activeRepository, ensureTemplatesFolder } = useFolders()
    const {
        findFile,
        findDirectory,
        scanMarkdownFiles,
        scanSubdirectories,
        readNotes,
        createSubdirectory,
        writeNoteFile,
        renameNoteFile,
        deleteNoteFile
    } = useFileStorage()

    const getTemplatesUri = useCallback(async () => {
        if (!activeRepository) return null
        return ensureTemplatesFolder(activeRepository)
    }, [activeRepository, ensureTemplatesFolder])

    const getFolderUri = useCallback(async (dir = '') => {
        let uri = await getTemplatesUri()

        for (const segment of dir.split('/').filter(Boolean)) {
            if (!uri) return null
            uri = findDirectory(uri, segment)?.uri
        }

        return uri || null
    }, [getTemplatesUri, findDirectory])

    const collectTemplates = useCallback(
        (dir, withContent) => collectTemplateTree(activeRepository.uri, dir, withContent, {
            scanMarkdownFiles,
            scanSubdirectories,
            readNotes
        }),
        [activeRepository, scanMarkdownFiles, scanSubdirectories, readNotes]
    )

    const collectFolders = useCallback(
        (dir) => collectTemplateFolders(activeRepository.uri, dir, scanSubdirectories),
        [activeRepository, scanSubdirectories]
    )

    const listTemplates = useCallback(async ({ withContent = true } = {}) => {
        if (!await getTemplatesUri()) return []

        return collectTemplates('', withContent)
    }, [getTemplatesUri, collectTemplates])

    const listTemplateFolders = useCallback(async () => (
        await getTemplatesUri() ? collectFolders('') : []
    ), [getTemplatesUri, collectFolders])

    const getTemplate = useCallback(async (path) => {
        const { dir, base } = splitTemplatePath(path)
        const uri = await getFolderUri(dir)
        if (!uri) return null

        const file = findFile(uri, base)
        if (!file) return null

        return { filename: path, name: stripNoteExtension(base), content: await file.text() }
    }, [getFolderUri, findFile])

    const updateTemplate = useCallback(async (currentPath, name, content) => {
        const { dir, base } = splitTemplatePath(currentPath)
        const uri = await getFolderUri(dir)
        if (!uri || !findFile(uri, base)) return currentPath

        const existingNames = (await scanMarkdownFiles(activeRepository.uri, templatesFolderOf(dir)))
            .map((file) => file.name)
        const filename = getUniqueFilename(existingNames, name, base)

        if (filename !== base) {
            await renameNoteFile(uri, base, filename)
        }

        writeNoteFile(uri, filename, content)
        notifyTemplatesChanged()
        return joinTemplatePath(dir, filename)
    }, [activeRepository, getFolderUri, findFile, scanMarkdownFiles, renameNoteFile, writeNoteFile])

    const deleteTemplate = useCallback(async (path) => {
        const { dir, base } = splitTemplatePath(path)
        const uri = await getFolderUri(dir)
        deleteNoteFile(uri, base)
        notifyTemplatesChanged()
    }, [getFolderUri, deleteNoteFile])

    const addTemplate = useCallback(async (name, content = '', folder = '') => {
        const uri = await getFolderUri(folder)
        const existingNames = (await scanMarkdownFiles(activeRepository.uri, templatesFolderOf(folder)))
            .map((file) => file.name)
        const filename = getUniqueFilename(existingNames, name, null)

        writeNoteFile(uri, filename, content)
        notifyTemplatesChanged()
        return joinTemplatePath(folder, filename)
    }, [activeRepository, getFolderUri, scanMarkdownFiles, writeNoteFile])

    const importTemplate = useCallback(async (fileUri, name, folder = '') => {
        const file = new File(fileUri)
        const content = await file.text()
        const title = (name || file.name).replace(TEMPLATE_FILE_EXTENSION_PATTERN, '')

        return addTemplate(title, content, folder)
    }, [addTemplate])

    const addTemplateFolder = useCallback(async (name, parent = '') => {
        const uri = await getFolderUri(parent)
        const folderName = sanitizeFilename(name, '')

        if (!findDirectory(uri, folderName)) createSubdirectory(uri, folderName)
        notifyTemplatesChanged()

        return joinTemplatePath(parent, folderName)
    }, [getFolderUri, findDirectory, createSubdirectory])

    return {
        listTemplates,
        listTemplateFolders,
        getTemplate,
        getFolderUri,
        updateTemplate,
        deleteTemplate,
        addTemplate,
        importTemplate,
        addTemplateFolder
    }
}
