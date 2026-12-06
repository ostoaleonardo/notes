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
        fileExists,
        folderExists,
        scanMarkdownFiles,
        scanSubdirectories,
        readNotes,
        createFolder,
        writeNoteFile,
        renameNoteFile,
        deleteNoteFile
    } = useFileStorage()

    const rootUri = activeRepository?.uri

    const hasTemplatesFolder = useCallback(async () => {
        if (!activeRepository) return false
        await ensureTemplatesFolder(activeRepository)

        return true
    }, [activeRepository, ensureTemplatesFolder])

    const collectTemplates = useCallback(
        (dir, withContent) => collectTemplateTree(rootUri, dir, withContent, {
            scanMarkdownFiles,
            scanSubdirectories,
            readNotes
        }),
        [rootUri, scanMarkdownFiles, scanSubdirectories, readNotes]
    )

    const collectFolders = useCallback(
        (dir) => collectTemplateFolders(rootUri, dir, scanSubdirectories),
        [rootUri, scanSubdirectories]
    )

    const listTemplates = useCallback(async ({ withContent = true } = {}) => {
        if (!await hasTemplatesFolder()) return []

        return collectTemplates('', withContent)
    }, [hasTemplatesFolder, collectTemplates])

    const listTemplateFolders = useCallback(async () => (
        await hasTemplatesFolder() ? collectFolders('') : []
    ), [hasTemplatesFolder, collectFolders])

    const getTemplate = useCallback(async (path) => {
        const { dir, base } = splitTemplatePath(path)
        const folderPath = templatesFolderOf(dir)
        if (!await hasTemplatesFolder() || !fileExists(rootUri, folderPath, base)) return null

        const [content] = await readNotes(rootUri, [joinPath(folderPath, base)])

        return { filename: path, name: stripNoteExtension(base), content: content ?? '' }
    }, [rootUri, hasTemplatesFolder, fileExists, readNotes])

    const updateTemplate = useCallback(async (currentPath, name, content) => {
        const { dir, base } = splitTemplatePath(currentPath)
        const folderPath = templatesFolderOf(dir)
        if (!await hasTemplatesFolder() || !fileExists(rootUri, folderPath, base)) return currentPath

        const existingNames = (await scanMarkdownFiles(rootUri, folderPath)).map((file) => file.name)
        const filename = getUniqueFilename(existingNames, name, base)

        if (filename !== base) {
            await renameNoteFile(rootUri, folderPath, base, filename)
        }

        writeNoteFile(rootUri, folderPath, filename, content)
        notifyTemplatesChanged()
        return joinTemplatePath(dir, filename)
    }, [
        rootUri,
        hasTemplatesFolder,
        fileExists,
        scanMarkdownFiles,
        renameNoteFile,
        writeNoteFile
    ])

    const deleteTemplate = useCallback(async (path) => {
        const { dir, base } = splitTemplatePath(path)

        if (await hasTemplatesFolder()) deleteNoteFile(rootUri, templatesFolderOf(dir), base)
        notifyTemplatesChanged()
    }, [rootUri, hasTemplatesFolder, deleteNoteFile])

    const addTemplate = useCallback(async (name, content = '', folder = '') => {
        const folderPath = templatesFolderOf(folder)
        await hasTemplatesFolder()
        const existingNames = (await scanMarkdownFiles(rootUri, folderPath)).map((file) => file.name)
        const filename = getUniqueFilename(existingNames, name, null)

        writeNoteFile(rootUri, folderPath, filename, content)
        notifyTemplatesChanged()
        return joinTemplatePath(folder, filename)
    }, [rootUri, hasTemplatesFolder, scanMarkdownFiles, writeNoteFile])

    const importTemplate = useCallback(async (fileUri, name, folder = '') => {
        const file = new File(fileUri)
        const content = await file.text()
        const title = (name || file.name).replace(TEMPLATE_FILE_EXTENSION_PATTERN, '')

        return addTemplate(title, content, folder)
    }, [addTemplate])

    const addTemplateFolder = useCallback(async (name, parent = '') => {
        const folderName = sanitizeFilename(name, '')
        const path = templatesFolderOf(joinTemplatePath(parent, folderName))
        await hasTemplatesFolder()

        if (!folderExists(rootUri, path)) createFolder(rootUri, path)
        notifyTemplatesChanged()

        return joinTemplatePath(parent, folderName)
    }, [rootUri, hasTemplatesFolder, folderExists, createFolder])

    return {
        listTemplates,
        listTemplateFolders,
        getTemplate,
        updateTemplate,
        deleteTemplate,
        addTemplate,
        importTemplate,
        addTemplateFolder
    }
}
