import {
    createContext,
    useCallback,
    useEffect,
    useEffectEvent,
    useMemo,
    useRef,
    useState
} from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useRepositoryData } from '@/shared/hooks/use-repository-data'
import { useFolders } from '@/shared/hooks/use-folders'
import { useStableMap } from '@/shared/hooks/use-stable-map'
import { useStableList } from '@/shared/hooks/use-stable-list'
import { useUtils } from '@/shared/hooks/use-utils'
import { useRecentNotes } from '@/shared/hooks/use-recent-notes'
import { collectTags } from '@/shared/utils/note-tags'
import { noteBodies } from '@/shared/utils/note-body'
import { getFolderPathByNote } from '@/shared/utils/note-path'
import { entryInfo } from '@/shared/utils/file-storage/entries'
import { isTemplatePath } from '@/shared/utils/template-path'
import { hasVanishedPaths } from '@/shared/utils/folder-paths'
import { mergeLoadedNotes } from '@/shared/utils/merge-loaded-notes'
import { applyRewrittenNotes } from '@/shared/utils/apply-rewritten-notes'
import { subscribeRewrittenNotes } from '@/shared/utils/link-update-channel'
import { getIndexingStatus, setIndexingStatus } from '@/shared/utils/indexing-status'
import { loadNotesFromIndex } from '@/shared/utils/index-notes'
import { trackIndexProgress } from '@/shared/utils/index-progress'
import { removeLegacySnapshots } from '@/shared/utils/file-storage/native-index'
import { syncRepositoryIndex } from '@/shared/utils/repository-index'
import { nativeSearch } from '@/shared/utils/native-search'
import { indexCoverage } from '@/shared/utils/index-coverage'
import { findUnlistedNote } from '@/shared/utils/find-unlisted-note'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { INDEXING_COMPLETE, INDEXING_NOTICE_MIN_FILES, INDEXING_STARTED } from '@/shared/constants/indexing'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { logError } from '@notes/shared/utils/log-error'
import { bootMark } from '@/shared/utils/boot-mark'
import { attempt } from '@/shared/utils/attempt'

export const NoteContext = createContext()

export const NoteProvider = ({ children }) => {
    const [notes, setNotes] = useState([])
    const [loadedRepositoryId, setLoadedRepositoryId] = useState(null)
    const [indexSyncRequest, setIndexSyncRequest] = useState(0)

    const loadRepositoryData = useRepositoryData()

    const {
        folders,
        scanningFolders,
        activeRepository
    } = useFolders()

    const { pinned, updatePinned } = useUtils()
    const { recent, removeRecent } = useRecentNotes()

    const treeKey = folders.map((folder) => folder.path).join('|')
    const previousRepositoryIdRef = useRef(null)

    const pruneStaleFavoritesRef = useLatestRef((loadedNotes) => {
        const folderPathByNote = new Set(loadedNotes.map((note) => note.path))
        const isStale = (entry) => (
            !isTemplatePath(entry) &&
            !folderPathByNote.has(entry) &&
            !entryInfo(activeRepository.id, entry)
        )

        const stalePinned = [...pinned].filter(isStale)
        if (stalePinned.length > 0) {
            const next = new Set(pinned)
            stalePinned.forEach((entry) => next.delete(entry))
            updatePinned(next)
        }

        recent.filter(isStale).forEach((entry) => removeRecent(entry))
    })

    const loadRunRef = useRef(0)
    const indexedSource = useMemo(() => ({
        sync: syncRepositoryIndex,
        list: loadNotesFromIndex
    }), [])
    const relistedSource = useMemo(() => ({
        ...indexedSource,
        sync: async (tree) => {
            await indexedSource.sync(tree)
            return true
        }
    }), [indexedSource])
    const isListInStepRef = useRef(false)
    const folderPathsRef = useRef([])

    const readStartSnapshot = async (repository) => {
        try {
            return await loadNotesFromIndex(repository, folders.map((folder) => folder.path))
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_LISTING_INDEXED_NOTES, error)
            return []
        }
    }

    const getNotesRef = useLatestRef(async (isRepositorySwitch) => {
        if (!activeRepository) return

        const id = ++loadRunRef.current
        const isCurrent = () => loadRunRef.current === id
        let awaitingFolders = false
        bootMark(BOOT_MARKS.LOAD_START, { isRepositorySwitch })

        const reportProgress = (done, total) => {
            if (!isCurrent()) return

            if (getIndexingStatus() || total >= INDEXING_NOTICE_MIN_FILES) {
                setIndexingStatus({ progress: done / total })
            }
        }

        const { error } = await attempt(async () => {
            let snapshot = notes

            if (isRepositorySwitch) {
                setLoadedRepositoryId(null)
                isListInStepRef.current = false
                snapshot = await readStartSnapshot(activeRepository)
                if (!isCurrent()) return

                setNotes(snapshot)
                isListInStepRef.current = snapshot.length > 0
                bootMark(BOOT_MARKS.SNAPSHOT_SET, { notes: snapshot.length })
                if (snapshot.length) setLoadedRepositoryId(activeRepository.id)
                else setIndexingStatus(INDEXING_STARTED)
            }

            awaitingFolders = scanningFolders
            if (awaitingFolders) return

            const source = isListInStepRef.current ? indexedSource : relistedSource
            isListInStepRef.current = false

            const stopTracking = trackIndexProgress(activeRepository.id, reportProgress)
            const { notes: loaded, changed } = await loadRepositoryData(
                folders,
                activeRepository,
                snapshot,
                source
            ).finally(stopTracking)
            if (!isCurrent()) return
            isListInStepRef.current = true
            bootMark(BOOT_MARKS.SCAN_DONE, { changed, notes: loaded.length })

            pruneStaleFavoritesRef.current(loaded)
            if (!changed) return

            setNotes((current) => mergeLoadedNotes(loaded, snapshot, current))
        }, { log: LOG_MESSAGES.ERROR_LOADING_NOTES })

        if (error) {
            if (isCurrent()) setIndexingStatus(null)
        }

        if (isCurrent() && !awaitingFolders) {
            setLoadedRepositoryId(activeRepository.id)
            bootMark(BOOT_MARKS.LOAD_END)
            if (getIndexingStatus()) setIndexingStatus(INDEXING_COMPLETE)
            setIndexSyncRequest((request) => request + 1)
        }
    })

    const reloadForTree = useEffectEvent(() => {
        if (!activeRepository) {
            loadRunRef.current++
            setIndexingStatus(null)
            return
        }

        const isRepositorySwitch = previousRepositoryIdRef.current !== activeRepository.id
        previousRepositoryIdRef.current = activeRepository.id
        if (scanningFolders && !isRepositorySwitch) return

        const folderPaths = folders.map((folder) => folder.path)
        if (hasVanishedPaths(folderPathsRef.current, folderPaths)) isListInStepRef.current = false
        folderPathsRef.current = folderPaths

        noteBodies.bind(activeRepository.id)

        getNotesRef.current(isRepositorySwitch)
    })

    useEffect(() => {
        removeLegacySnapshots()
    }, [])

    useEffect(() => subscribeRewrittenNotes((saved) => {
        setNotes((current) => applyRewrittenNotes(current, saved))
    }), [])

    useEffect(() => {
        reloadForTree()
    }, [
        treeKey,
        activeRepository?.id,
        scanningFolders
    ])

    const syncIndex = useEffectEvent(async () => {
        if (!activeRepository) return

        const startNotes = notes

        try {
            await indexCoverage.refresh(startNotes, activeRepository.id)
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_REFRESHING_SEARCH_INDEX, error)
        }

        try {
            await nativeSearch.warm(activeRepository, startNotes)
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_WARMING_SEARCH, error)
        }
    })

    useEffect(() => {
        if (indexSyncRequest > 0) syncIndex()
    }, [indexSyncRequest])

    const loading = loadedRepositoryId !== activeRepository?.id

    const notesByPath = useMemo(() => new Map(notes.map((note) => [note.path, note])), [notes])

    const clear = useCallback(() => {
        setNotes([])
    }, [])

    const latestRef = useLatestRef({ notesByPath, activeRepository })

    const findNote = useCallback(async (path) => {
        const { notesByPath: listed, activeRepository: repository } = latestRef.current
        if (listed.has(path)) return listed.get(path)

        const found = await findUnlistedNote(repository, path)

        if (found && latestRef.current.activeRepository.id === repository.id) {
            setNotes((current) => (
                current.some((note) => note.path === path) ? current : [...current, found]
            ))
        }

        return found
    }, [latestRef])

    const tags = useStableList(useMemo(() => collectTags(notes), [notes]))

    const folderPathByNote = useStableMap(useMemo(() => getFolderPathByNote(notes), [notes]))

    const value = useMemo(() => ({
        notes,
        notesByPath,
        folderPathByNote,
        setNotes,
        tags,
        loading,
        clear,
        findNote
    }), [
        notes,
        notesByPath,
        folderPathByNote,
        tags,
        loading,
        clear,
        findNote
    ])

    return (
        <NoteContext.Provider value={value}>
            {children}
        </NoteContext.Provider>
    )
}
