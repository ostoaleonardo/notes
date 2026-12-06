import { randomUUID } from 'expo-crypto'

import { getNoteKey } from '@/shared/utils/note-key'
import { getUniqueFilename } from '@/shared/utils/note-filename'
import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'
import { composeNoteFile } from '@/shared/utils/note-file-content'
import { buildLegacyNoteBody } from '@/shared/utils/legacy-note-body'

import { LEGACY_ALL_TAG_ID } from '@/shared/constants/default-values'
import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import { IMAGES_FOLDER_NAME, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'
import { DEFAULT_IMAGE_EXTENSION, IMAGE_EXTENSION_PATTERN } from '@/shared/constants/image'
import { NOTE_KEY_PREFIX } from '@/shared/constants/note-key'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { logError } from '@/shared/utils/log-error'

const migrateLegacyBlobNotes = async (storage) => {
    const legacy = await storage.getItem(STORAGE_KEYS.NOTES)
    if (!legacy) return

    const legacyNotes = JSON.parse(legacy)
    await storage.multiSet(legacyNotes.map((note) => [getNoteKey(note.id), JSON.stringify(note)]))
    await storage.removeItem(STORAGE_KEYS.NOTES)
}

const migrateLegacyImages = async (images, rootPath, fileStorage) => {
    const migrated = []
    let failed = 0

    for (const uri of images) {
        try {
            const extension = (uri.match(IMAGE_EXTENSION_PATTERN) || [])[1] || DEFAULT_IMAGE_EXTENSION
            const file = await fileStorage.copyImageFile(
                rootPath,
                IMAGES_FOLDER_NAME,
                `${randomUUID()}.${extension}`,
                uri
            )
            migrated.push(file.uri)
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_MIGRATING_LEGACY_NOTE_IMAGE, error)
            failed++
        }
    }

    return { migrated, failed }
}

const resolveTagNames = (values, tagNameById) => {
    const names = values
        .filter((value) => value !== LEGACY_ALL_TAG_ID)
        .map((value) => tagNameById.get(value) ?? value)

    return [...new Set(names)]
}

const loadLegacyTagNameById = async (storage) => {
    const stored = JSON.parse(await storage.getItem(STORAGE_KEYS.CATEGORIES) || '[]')

    const map = new Map()
    for (const tag of stored) {
        if (tag && typeof tag === 'object' && tag.id) map.set(tag.id, tag.name)
    }

    return map
}

const migrateStorageNotesToFiles = async (rootRepository, storage, fileStorage, loadTagNameById) => {
    const keys = await storage.getAllKeys()
    const noteKeys = keys.filter((key) => key.startsWith(NOTE_KEY_PREFIX))
    const report = { renamedNotes: 0, failedImages: 0 }
    if (noteKeys.length === 0) return report

    const entries = await storage.multiGet(noteKeys)
    const tagNameById = await loadTagNameById()

    const rootFiles = await fileStorage.scanMarkdownFiles(rootRepository.rootPath, ROOT_FOLDER_PATH)
    const existingNames = rootFiles.map((file) => file.name)
    fileStorage.ensureFolder(rootRepository.rootPath, IMAGES_FOLDER_NAME)

    for (const [key, value] of entries) {
        const note = JSON.parse(value)
        const filename = getUniqueFilename(existingNames, note.title, null)
        existingNames.push(filename)
        if (filename !== getUniqueFilename([], note.title, null)) report.renamedNotes++

        const { migrated: imageUris, failed } = await migrateLegacyImages(note.images || [], rootRepository.rootPath, fileStorage)
        report.failedImages += failed

        const tags = resolveTagNames(note.tags || note.categories || [], tagNameById)
        const content = composeNoteFile({ tags }, buildLegacyNoteBody(note, imageUris))

        fileStorage.writeNoteFile(rootRepository.rootPath, ROOT_FOLDER_PATH, filename, content)
        await storage.removeItem(key)
    }

    return report
}

const loadIndexedNotes = async (tree, rootRepository, previousNotes, indexed) => {
    if ((await indexed.sync(tree)) === false) return { notes: previousNotes, changed: false }

    const previousByPath = new Map(previousNotes.map((note) => [note.path, note]))
    const listed = await indexed.list(rootRepository, tree.map((folder) => folder.path))

    const notes = listed.map((note) => {
        const previous = previousByPath.get(note.path)

        return previous?.updatedAt === note.updatedAt ? previous : note
    })

    return {
        notes,
        changed: notes.length !== previousNotes.length || notes.some((note) => previousByPath.get(note.path) !== note)
    }
}

const migrateLegacyVersionFiles = async (tree, rootPath, storage, fileStorage) => {
    const migratedKey = STORAGE_KEYS.LEGACY_VERSIONS_MIGRATED_PREFIX + rootPath
    if (await storage.getItem(migratedKey)) return

    for (const folder of tree) {
        await fileStorage.migrateLegacyVersions(rootPath, folder.path)
    }

    if (fileStorage.folderExists(rootPath, TEMPLATES_FOLDER_NAME)) {
        await fileStorage.migrateLegacyVersions(rootPath, TEMPLATES_FOLDER_NAME)
    }

    await storage.setItem(migratedKey, 'true')
}

export const loadRepositoryData = async (
    tree,
    rootRepository,
    storage,
    fileStorage,
    previousNotes,
    indexed
) => {
    const rootPath = rootRepository.rootPath

    await migrateLegacyBlobNotes(storage)

    const migration = await migrateStorageNotesToFiles(
        rootRepository,
        storage,
        fileStorage,
        () => loadLegacyTagNameById(storage)
    )

    await migrateLegacyVersionFiles(tree, rootPath, storage, fileStorage)

    const { notes, changed } = await loadIndexedNotes(tree, rootRepository, previousNotes, indexed)

    return { notes, changed, migration }
}
