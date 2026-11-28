import { act, renderHook } from '@testing-library/react-native'

import { useSearchResults } from '../use-search-results'
import { logError } from '@/shared/utils/log-error'
import { nativeSearch } from '@/shared/utils/native-search'
import { parseSearchQuery } from '@/shared/utils/search-parser'
import { MOCK_FOLDER_PATH_BY_NOTE, MOCK_SEARCH_NOTES } from '@/shared/utils/__fixtures__/search-query'

import { NOTE_SORTS } from '@/shared/constants/note-sort'
import { SEARCH_PAGE_SIZE } from '@/shared/constants/search-index'

jest.mock('@/shared/utils/log-error', () => ({ logError: jest.fn() }))
jest.mock('@/shared/utils/native-search', () => ({
    nativeSearch: { open: jest.fn() }
}))

const PINNED = new Set()
const MANY_NOTES = Array.from(
    { length: SEARCH_PAGE_SIZE * 2 + 1 },
    (_, index) => ({ path: `many-${index}` })
)

const buildProps = (query, overrides = {}) => ({
    enabled: true,
    ast: parseSearchQuery(query),
    notes: MOCK_SEARCH_NOTES,
    folderPathByNote: MOCK_FOLDER_PATH_BY_NOTE,
    pinned: PINNED,
    matchCase: false,
    sort: NOTE_SORTS.NAME_ASC,
    ...overrides
})

const paths = (result) => result.current.results.map((note) => note.path)

const flush = () => act(async () => {
    await jest.runAllTimersAsync()
})

const createCursor = (batches) => {
    const next = jest.fn()

    batches.forEach((batch) => next.mockImplementationOnce(async (target, onProgress) => {
        if (batch.found.length) onProgress?.(batch.found)

        return batch
    }))

    return { next, close: jest.fn() }
}

describe('search results', () => {
    beforeEach(() => {
        jest.useFakeTimers()
        logError.mockClear()
        nativeSearch.open.mockReset()
    })

    afterEach(() => {
        jest.useRealTimers()
    })

    test('is empty and finished while the search is disabled', async () => {
        const props = buildProps('agenda', { enabled: false })
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(result.current.results).toEqual([])
        expect(result.current.done).toBe(true)
        expect(nativeSearch.open).not.toHaveBeenCalled()
    })

    test('shows what the native search finds', async () => {
        nativeSearch.open.mockResolvedValue(
            createCursor([{ found: [MOCK_SEARCH_NOTES[2]], done: true }])
        )

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(paths(result)).toEqual(['note-3'])
        expect(result.current.done).toBe(true)
        expect(result.current.scanning).toBe(false)
    })

    test('scans until everything was found and shows matches as they arrive', async () => {
        let release
        const gate = new Promise((resolve) => { release = resolve })
        const next = jest.fn(async (target, onProgress) => {
            onProgress([MOCK_SEARCH_NOTES[0]], { scanned: 1, total: 2 })
            await gate
            onProgress([MOCK_SEARCH_NOTES[1]], { scanned: 2, total: 2 })

            return { found: [MOCK_SEARCH_NOTES[0], MOCK_SEARCH_NOTES[1]], done: true }
        })
        nativeSearch.open.mockResolvedValue({ next, close: jest.fn() })

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(paths(result)).toEqual([MOCK_SEARCH_NOTES[0].path])
        expect(result.current.scanning).toBe(true)
        expect(result.current.progress).toBe(0.5)

        await act(async () => {
            release()
            await jest.runAllTimersAsync()
        })

        expect(paths(result)).toEqual([MOCK_SEARCH_NOTES[0].path, MOCK_SEARCH_NOTES[1].path])
        expect(result.current.done).toBe(true)
        expect(result.current.progress).toBeNull()
        expect(next).toHaveBeenCalledTimes(1)
        expect(next.mock.calls[0][0]).toBe(Infinity)
    })

    test('counts every match but only shows the first page', async () => {
        nativeSearch.open.mockResolvedValue(
            createCursor([{ found: MANY_NOTES, done: true }])
        )

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(result.current.count).toBe(MANY_NOTES.length)
        expect(result.current.results).toHaveLength(SEARCH_PAGE_SIZE)
    })

    test('keeps the shown page while more matches arrive', async () => {
        let release
        const gate = new Promise((resolve) => { release = resolve })
        const firstPage = MANY_NOTES.slice(0, SEARCH_PAGE_SIZE)
        const next = jest.fn(async (target, onProgress) => {
            onProgress(firstPage, { scanned: 1, total: 2 })
            await gate
            onProgress(MANY_NOTES.slice(SEARCH_PAGE_SIZE), { scanned: 2, total: 2 })

            return { found: MANY_NOTES, done: true }
        })
        nativeSearch.open.mockResolvedValue({ next, close: jest.fn() })

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()
        const shown = result.current.results

        await act(async () => {
            release()
            await jest.runAllTimersAsync()
        })

        expect(result.current.count).toBe(MANY_NOTES.length)
        expect(result.current.results).toBe(shown)
    })

    test('shows one more page each time the list asks for more', async () => {
        nativeSearch.open.mockResolvedValue(
            createCursor([{ found: MANY_NOTES, done: true }])
        )

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()
        await act(async () => result.current.loadMore())

        expect(result.current.results).toHaveLength(SEARCH_PAGE_SIZE * 2)

        await act(async () => result.current.loadMore())
        await act(async () => result.current.loadMore())

        expect(result.current.results).toHaveLength(MANY_NOTES.length)
    })

    test('has no progress while the core does not know how many notes it will scan', async () => {
        let release
        const gate = new Promise((resolve) => { release = resolve })
        const next = jest.fn(async (target, onProgress) => {
            onProgress([], { scanned: 0, total: 0 })
            await gate

            return { found: [], done: true }
        })
        nativeSearch.open.mockResolvedValue({ next, close: jest.fn() })

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(result.current.progress).toBeNull()

        await act(async () => {
            release()
            await jest.runAllTimersAsync()
        })
    })

    test('finishes with no results when the core cannot evaluate the query', async () => {
        nativeSearch.open.mockResolvedValue(null)

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(result.current.results).toEqual([])
        expect(result.current.done).toBe(true)
        expect(result.current.loading).toBe(false)
        expect(logError).not.toHaveBeenCalled()
    })

    test('finishes and logs when the native search fails to open', async () => {
        nativeSearch.open.mockRejectedValue(new Error('no engine'))

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(result.current.results).toEqual([])
        expect(result.current.done).toBe(true)
        expect(logError).toHaveBeenCalled()
    })

    test('finishes and logs when a native step fails', async () => {
        const cursor = createCursor([])
        cursor.next.mockRejectedValue(new Error('read failed'))
        nativeSearch.open.mockResolvedValue(cursor)

        const props = buildProps('happy')
        const { result } = await renderHook(() => useSearchResults(props))

        await flush()

        expect(result.current.done).toBe(true)
        expect(result.current.scanning).toBe(false)
        expect(logError).toHaveBeenCalled()
    })

    test('hides the previous results until the new search settles', async () => {
        nativeSearch.open.mockResolvedValue(
            createCursor([{ found: [MOCK_SEARCH_NOTES[2]], done: true }])
        )

        const { result, rerender } = await renderHook(
            (props) => useSearchResults(props),
            { initialProps: buildProps('happy') }
        )

        await flush()
        expect(paths(result)).toEqual(['note-3'])

        nativeSearch.open.mockReturnValue(new Promise(() => {}))
        await rerender(buildProps('agenda'))

        expect(result.current.results).toEqual([])
        expect(result.current.loading).toBe(true)
    })

    test('clears the results when the search is disabled', async () => {
        nativeSearch.open.mockResolvedValue(
            createCursor([{ found: [MOCK_SEARCH_NOTES[2]], done: true }])
        )

        const { result, rerender } = await renderHook(
            (props) => useSearchResults(props),
            { initialProps: buildProps('happy') }
        )

        await flush()
        await rerender(buildProps('happy', { enabled: false }))
        await flush()

        expect(result.current.results).toEqual([])
        expect(result.current.done).toBe(true)
    })

    test('closes the native search when the search changes or ends', async () => {
        const cursor = createCursor([{ found: [], done: false }])
        nativeSearch.open.mockResolvedValue(cursor)

        const props = buildProps('happy')
        const { unmount } = await renderHook(() => useSearchResults(props))

        await flush()
        await unmount()

        expect(cursor.close).toHaveBeenCalled()
    })

    test('closes a native search that opens after the search was cancelled', async () => {
        const cursor = createCursor([])
        let release
        nativeSearch.open.mockReturnValue(new Promise((resolve) => { release = resolve }))

        const props = buildProps('happy')
        const { unmount } = await renderHook(() => useSearchResults(props))

        await unmount()
        await act(async () => release(cursor))

        expect(cursor.close).toHaveBeenCalled()
        expect(cursor.next).not.toHaveBeenCalled()
    })
})
