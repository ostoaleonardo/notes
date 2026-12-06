import {
    createContext,
    useCallback,
    useEffect,
    useEffectEvent,
    useMemo,
    useRef,
    useState
} from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { useOnForeground } from '@/shared/hooks/use-on-foreground'
import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useRepositoryData } from '@/shared/hooks/use-repository-data'
import { useFolders } from '@/shared/hooks/use-folders'
import { useStableMap } from '@/shared/hooks/use-stable-map'
import { useStableList } from '@/shared/hooks/use-stable-list'
import { useUtils } from '@/shared/hooks/use-utils'
import { useRecentNotes } from '@/shared/hooks/use-recent-notes'
import { collectTags } from '@/shared/utils/note-tags'
import { getFolderPathByNote } from '@/shared/utils/note-path'
import { isTemplatePath } from '@/shared/utils/template-path'
import { mergeLoadedNotes } from '@/shared/utils/merge-loaded-notes'
import { getIndexingStatus, setIndexingStatus } from '@/shared/utils/indexing-status'
import { isBodylessRepository } from '@/shared/utils/body-mode'
import { loadNotesFromIndex } from '@/shared/utils/index-notes'
import { registerRepositoryRoot } from '@/shared/utils/repository-roots'
import { syncRepositoryIndex } from '@/shared/utils/repository-index'
import { nativeSearch } from '@/shared/utils/native-search'
import { indexCoverage } from '@/shared/utils/index-coverage'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { INDEXING_COMPLETE, INDEXING_NOTICE_MIN_FILES, INDEXING_STARTED } from '@/shared/constants/indexing'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { logError } from '@/shared/utils/log-error'
import { bootMark } from '@/shared/utils/boot-mark'
import { attempt } from '@/shared/utils/attempt'

export const NoteContext = createContext()

export const NoteProvider = ({ children }) => {
    const [notes, setNotes] = useState([])
    const [loadedFolderId, setLoadedFolderId] = useState(null)
    const [indexSyncRequest, setIndexSyncRequest] = useState(0)

    const loadRepositoryData = useRepositoryData()
    const { readRepositoryIndex, writeRepositoryIndex } = useFileStorage()

    const {
        activeFolder,
        activeFolderTree
    } = useFolders()

    const { pinned, updatePinned } = useUtils()
    const { recent, removeRecent } = useRecentNotes()

    const treeKey = activeFolderTree.map((folder) => folder.uri).join('|')
    const previousFolderIdRef = useRef(null)

    const pruneStaleFavoritesRef = useLatestRef((loadedNotes) => {
        const folderPathByNote = new Set(loadedNotes.map((note) => note.path))
        const isStale = (entry) => !isTemplatePath(entry) && !folderPathByNote.has(entry)

        const stalePinned = [...pinned].filter(isStale)
        if (stalePinned.length > 0) {
            const next = new Set(pinned)
            stalePinned.forEach((entry) => next.delete(entry))
            updatePinned(next)
        }

        recent.filter(isStale).forEach((entry) => removeRecent(entry))
    })

    const loadRunRef = useRef({ id: 0, running: false })
    const bodylessRef = useRef(false)

    const indexedSource = useMemo(() => ({
        sync: syncRepositoryIndex,
        list: loadNotesFromIndex
    }), [])

    const readStartSnapshot = async (rootId) => {
        const ids = activeFolderTree.map((folder) => folder.id)

        bodylessRef.current = await isBodylessRepository(ids)

        if (bodylessRef.current) {
            try {
                return await loadNotesFromIndex(ids)
            } catch (error) {
                logError(LOG_MESSAGES.ERROR_LISTING_INDEXED_NOTES, error)
                bodylessRef.current = false
            }
        }

        return readRepositoryIndex(rootId)
    }

    const getNotesRef = useLatestRef(async (isRepositorySwitch) => {
        if (!activeFolder) return

        const run = loadRunRef.current
        const id = ++run.id
        const isCurrent = () => run.id === id
        run.running = true
        bootMark(BOOT_MARKS.LOAD_START, { isRepositorySwitch })

        const rootRepository = activeFolderTree[0] || activeFolder
        registerRepositoryRoot(rootRepository)
        const reportProgress = (done, total) => {
            if (!isCurrent()) return

            if (getIndexingStatus() || total >= INDEXING_NOTICE_MIN_FILES) {
                setIndexingStatus({ progress: done / total })
            }
        }

        const { error } = await attempt(async () => {
            let snapshot = notes

            if (isRepositorySwitch) {
                setLoadedFolderId(null)
                snapshot = await readStartSnapshot(rootRepository.id)
                if (!isCurrent()) return

                setNotes(snapshot)
                bootMark(BOOT_MARKS.SNAPSHOT_SET, { notes: snapshot.length })
                if (snapshot.length) setLoadedFolderId(activeFolder.id)
                else setIndexingStatus(INDEXING_STARTED)
            }

            const { notes: loaded, changed } = await loadRepositoryData(
                activeFolderTree,
                rootRepository,
                snapshot,
                reportProgress,
                bodylessRef.current ? indexedSource : undefined
            )
            if (!isCurrent()) return
            bootMark(BOOT_MARKS.SCAN_DONE, { changed, notes: loaded.length })

            pruneStaleFavoritesRef.current(loaded)
            if (!changed) return

            setNotes((current) => mergeLoadedNotes(loaded, snapshot, current))
            if (!bodylessRef.current) writeRepositoryIndex(rootRepository.id, loaded)
        }, { log: LOG_MESSAGES.ERROR_LOADING_NOTES })

        if (error) {
            if (isCurrent()) setIndexingStatus(null)
        }

        if (isCurrent()) {
            run.running = false
            setLoadedFolderId(activeFolder.id)
            bootMark(BOOT_MARKS.LOAD_END)
            if (getIndexingStatus()) setIndexingStatus(INDEXING_COMPLETE)
            setIndexSyncRequest((request) => request + 1)
        }
    })

    const reloadForTree = useEffectEvent(() => {
        if (!activeFolder) return

        const isRepositorySwitch = previousFolderIdRef.current !== activeFolder.id
        previousFolderIdRef.current = activeFolder.id

        getNotesRef.current(isRepositorySwitch)
    })

    useEffect(() => {
        reloadForTree()
    }, [treeKey])

    useOnForeground(() => {
        if (!loadRunRef.current.running) getNotesRef.current(false)
    })

    const syncIndex = useEffectEvent(async () => {
        const startNotes = notes

        await syncRepositoryIndex(activeFolderTree)

        try {
            await indexCoverage.refresh(startNotes, activeFolderTree[0].id)
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_REFRESHING_SEARCH_INDEX, error)
        }

        try {
            await nativeSearch.warm(startNotes)
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_WARMING_SEARCH, error)
        }
    })

    useEffect(() => {
        if (indexSyncRequest > 0) syncIndex()
    }, [indexSyncRequest])

    const loading = loadedFolderId !== activeFolder?.id

    const clear = useCallback(() => {
        setNotes([])
    }, [])

    const tags = useStableList(useMemo(() => collectTags(notes), [notes]))
    const notesByPath = useMemo(() => new Map(notes.map((note) => [note.path, note])), [notes])

    const folderPathByNote = useStableMap(useMemo(() => getFolderPathByNote(notes), [notes]))

    const value = useMemo(() => ({
        notes,
        notesByPath,
        folderPathByNote,
        setNotes,
        tags,
        loading,
        clear
    }), [
        notes,
        notesByPath,
        folderPathByNote,
        tags,
        loading,
        clear
    ])

    return (
        <NoteContext.Provider value={value}>
            {children}
        </NoteContext.Provider>
    )
}
