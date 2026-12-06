import { useEffect, useEffectEvent } from 'react'
import { AppState, DevSettings } from 'react-native'
import { registerDevMenuItems } from 'expo-dev-menu'
import { Directory, File, Paths } from 'expo-file-system'
import legacyNotes from '../../../legacy/notes.json'
import legacyTags from '../../../legacy/categories.json'

import { useStorage } from './use-storage'
import { usePro } from './use-pro'
import { useFileStorage } from './use-file-storage'
import { useFolders } from './use-folders'

import { getWelcomeNote } from '@/shared/utils/welcome-note'
import { hasDirectAccess, requestDirectAccess } from '@/shared/utils/direct-access'
import { revokePermissions } from '@/shared/utils/permissions'
import { startStallDetector } from '@/shared/utils/stall-detector'
import { sanitizeFilename } from '@/shared/utils/note-filename'
import { getVersionLocation } from '@/shared/utils/note-version-location'
import { composeNoteFile, decomposeNoteFile } from '@/shared/utils/note-file-content'
import { buildDevTestPlan, groupDevData, parseDevDataKey } from '@/shared/utils/dev-test-data'
import { readBundledBytes, readBundledText } from '@/shared/utils/bundled-asset'
import { getFileMimeType } from '@/shared/utils/attachments'
import { invalidateMediaIndex } from '@/shared/utils/media-index'
import { checkIndex } from '@/shared/utils/index-check'
import { checkScale } from '@/shared/utils/scale-check'

import { APP_STATES } from '@/shared/constants/app-state'
import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import {
    IMAGES_FOLDER_NAME,
    NOTE_FILE_EXTENSION,
    NOTES_FOLDER_NAME,
    PATH_SEPARATOR,
    TEMPLATES_FOLDER_NAME
} from '@/shared/constants/file-storage'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { PINNED_TYPES, STATE_FILES } from '@/shared/constants/repository-state'
import {
    DEV_DATA_KINDS,
    DEV_TEST_PINNED_TITLES,
    STALL_CHECK_INTERVAL_MS,
    STALL_THRESHOLD_MS,
    LEGACY_SEED_IMAGE_BASE64,
    LEGACY_SEED_IMAGE_FILENAME
} from '@/shared/constants/dev-menu'
import { attempt } from '@/shared/utils/attempt'
import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'
import { templatesFolderOf } from '@/shared/utils/template-path'
import { TEMPLATE_PATH_SEPARATOR } from '@/shared/constants/template-paths'

const devData = require.context('../../dev-data', true, /\.(md|png|txt|pdf|wav|mp4)$/)

const loadDevData = () => Promise.all(devData.keys().map(async (key) => {
    const entry = parseDevDataKey(key)
    const module = devData(key)

    return entry.kind === DEV_DATA_KINDS.ATTACHMENTS
        ? { ...entry, bytes: await readBundledBytes(module) }
        : { ...entry, content: await readBundledText(module) }
}))

export function useDevMenu() {
    const { setItem, removeItem } = useStorage()
    const { pro, setPro } = usePro()

    const {
        writeNoteFile,
        readNotes,
        scanMarkdownFiles,
        fileExists,
        clearRepository,
        createFolder,
        ensureFolder,
        deleteFolder,
        readState,
        writeState
    } = useFileStorage()

    const {
        repositories,
        folders,
        activeRepository,
        activeRepositoryId,
        buildRepository
    } = useFolders()

    const resetApp = async () => {
        if (activeRepository) {
            await clearRepository(getVersionLocation(folders, ROOT_FOLDER_PATH))
            deleteFolder(activeRepository.uri, TEMPLATES_FOLDER_NAME)
            deleteFolder(activeRepository.uri, NOTES_FOLDER_NAME)
        }

        await setItem(STORAGE_KEYS.REPOSITORIES, JSON.stringify([]))
        await setItem(STORAGE_KEYS.ACTIVE_REPOSITORY, '')

        DevSettings.reload()
    }

    const resetPermissions = async () => {
        revokePermissions()
        await removeItem(STORAGE_KEYS.DIRECT_ACCESS_DISMISSED)

        if (hasDirectAccess()) requestDirectAccess()
    }

    const seedLegacyDump = async () => {
        const image = new File(Paths.cache, LEGACY_SEED_IMAGE_FILENAME)
        if (!image.exists) image.create()
        image.write(Uint8Array.from(atob(LEGACY_SEED_IMAGE_BASE64), (char) => char.charCodeAt(0)))

        const notes = legacyNotes.map((note) => ({
            ...note,
            images: note.images.map(() => image.uri)
        }))

        await setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes))
        await setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(legacyTags))
    }

    const writeTestNotes = (notes, rootUri) => {
        notes.forEach(({ folder, filename, content }) => {
            writeNoteFile(rootUri, folder.join(PATH_SEPARATOR), filename, content)
        })
    }

    const writeTestTemplates = (templates, rootUri) => {
        ensureFolder(rootUri, TEMPLATES_FOLDER_NAME)

        templates.forEach(({ folder, filename, content }) => {
            const folderPath = templatesFolderOf(folder.join(TEMPLATE_PATH_SEPARATOR))

            createFolder(rootUri, folderPath)
            writeNoteFile(rootUri, folderPath, filename, content)
        })
    }

    const writeTestFiles = (files, rootUri) => {
        const imagesUri = ensureFolder(rootUri, IMAGES_FOLDER_NAME).uri

        files.forEach(({ filename, bytes }) => {
            if (fileExists(rootUri, IMAGES_FOLDER_NAME, filename)) return

            new Directory(imagesUri).createFile(filename, getFileMimeType(filename)).write(bytes)
        })

        invalidateMediaIndex()
    }

    const generateTestData = async () => {
        await attempt(async () => {
            const plan = buildDevTestPlan(groupDevData(await loadDevData()))
            let root = activeRepository
            let created = null

            if (!root) {
                const directory = await Directory.pickDirectoryAsync()
                if (repositories.some((repository) => repository.uri === directory.uri)) return

                root = buildRepository(directory, true)
                created = root
            }

            plan.folders.forEach((segments) => createFolder(root.uri, segments.join(PATH_SEPARATOR)))

            writeTestNotes(plan.notes, root.uri)
            writeTestTemplates(plan.templates, root.uri)
            writeTestFiles(plan.files, root.uri)

            const pinnedItems = await readState(root.uri, STATE_FILES.PINNED, [])
            const pinnedPaths = new Set(pinnedItems.map((item) => item.path))

            DEV_TEST_PINNED_TITLES.forEach((title) => {
                const path = `${sanitizeFilename(title)}${NOTE_FILE_EXTENSION}`
                if (!pinnedPaths.has(path)) {
                    pinnedItems.push({ type: PINNED_TYPES.FILE, ctime: Date.now(), path })
                }
            })
            await writeState(root.uri, STATE_FILES.PINNED, pinnedItems)

            if (created) {
                await setItem(STORAGE_KEYS.REPOSITORIES, JSON.stringify([...repositories, created]))
            }
            if (!activeRepositoryId) await setItem(STORAGE_KEYS.ACTIVE_REPOSITORY, root.id)

            DevSettings.reload()
        }, { log: LOG_MESSAGES.ERROR_GENERATING_TEST_DATA })

    }

    const createWelcomeNote = async () => {
        if (!activeRepository) return

        const uri = activeRepository.uri
        const { title, content } = getWelcomeNote()
        const filename = `${sanitizeFilename(title)}${NOTE_FILE_EXTENSION}`

        const [existing] = await readNotes(uri, [filename])
        const previous = existing == null ? null : decomposeNoteFile(existing)

        writeNoteFile(uri, ROOT_FOLDER_PATH, filename, composeNoteFile({ tags: previous?.tags || [] }, content))

        DevSettings.reload()
    }

    const registerItems = useEffectEvent(() => {
        registerDevMenuItems([
            {
                name: 'Reset app',
                callback: resetApp,
                shouldCollapse: true
            },
            {
                name: 'Revoke permissions',
                callback: resetPermissions,
                shouldCollapse: true
            },
            {
                name: 'Check native index',
                callback: () => checkIndex(repositories, scanMarkdownFiles).catch((error) => console.log('[index] failed', error)),
                shouldCollapse: true
            },
            {
                name: 'Check scale',
                callback: () => checkScale().catch((error) => console.log('[scale] failed', error)),
                shouldCollapse: true
            },
            {
                name: 'Seed legacy dump',
                callback: seedLegacyDump,
                shouldCollapse: true
            },
            {
                name: 'Generate test data',
                callback: generateTestData,
                shouldCollapse: true
            },
            {
                name: 'Create/replace welcome note',
                callback: createWelcomeNote,
                shouldCollapse: true
            },
            {
                name: pro ? 'Disable (Pro)' : 'Enable (Pro)',
                callback: () => setPro(!pro),
                shouldCollapse: true
            }
        ])
    })

    useEffect(() => {
        const start = () => startStallDetector({
            intervalMs: STALL_CHECK_INTERVAL_MS,
            thresholdMs: STALL_THRESHOLD_MS,
            onStall: (ms) => console.log(`[stall] JS thread blocked for ${ms} ms`)
        })

        let stop = start()

        const subscription = AppState.addEventListener('change', (state) => {
            stop()
            if (state === APP_STATES.ACTIVE) stop = start()
        })

        return () => {
            stop()
            subscription.remove()
        }
    }, [])

    useEffect(() => {
        registerItems()
    }, [
        pro,
        repositories,
        folders,
        activeRepository,
        activeRepositoryId
    ])
}
