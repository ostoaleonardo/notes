import { renderHook, waitFor } from '@testing-library/react-native'

import { useDescendantNoteCounts } from '../use-descendant-note-counts'
import { logError } from '@/shared/utils/log-error'

import { REPOSITORY_COUNT_BATCH } from '@/features/repositories/constants/repository-counts'

jest.mock('@/shared/utils/log-error', () => ({ logError: jest.fn() }))

const folder = (index) => ({ path: `folder-${index}`, uri: `content://folder-${index}` })

const scanWithCounts = (counts) => jest.fn(async (uri) => (
    Array.from({ length: counts[uri] ?? 0 }, (_, index) => ({ name: `${index}.md` }))
))

describe('descendant note counts', () => {
    test('counts the notes of every folder', async () => {
        const descendants = [folder(1), folder(2)]
        const scan = scanWithCounts({ 'content://folder-1': 3, 'content://folder-2': 1 })

        const { result } = await renderHook(() => useDescendantNoteCounts(descendants, scan, true))

        await waitFor(() => expect(result.current.counts).toEqual({ 'folder-1': 3, 'folder-2': 1 }))
        expect(result.current.loading).toBe(false)
    })

    test('scans the folders in batches', async () => {
        const descendants = Array.from({ length: REPOSITORY_COUNT_BATCH + 1 }, (_, index) => folder(index))
        const scan = scanWithCounts({})

        const { result } = await renderHook(() => useDescendantNoteCounts(descendants, scan, true))

        await waitFor(() => expect(Object.keys(result.current.counts)).toHaveLength(descendants.length))
        expect(scan).toHaveBeenCalledTimes(descendants.length)
    })

    test('does not scan while disabled', async () => {
        const scan = scanWithCounts({})
        const descendants = [folder(1)]

        const { result } = await renderHook(() => useDescendantNoteCounts(descendants, scan, false))

        expect(scan).not.toHaveBeenCalled()
        expect(result.current.counts).toEqual({})
    })

    test('is loading until the first counts arrive', async () => {
        let release
        const scan = jest.fn(() => new Promise((resolve) => { release = resolve }))
        const descendants = [folder(1)]

        const { result } = await renderHook(() => useDescendantNoteCounts(descendants, scan, true))

        expect(result.current.loading).toBe(true)

        release([])

        await waitFor(() => expect(result.current.loading).toBe(false))
    })

    test('stops loading and logs when a folder cannot be scanned', async () => {
        const scan = jest.fn(async () => { throw new Error('permission lost') })
        const descendants = [folder(1)]

        const { result } = await renderHook(() => useDescendantNoteCounts(descendants, scan, true))

        await waitFor(() => expect(result.current.loading).toBe(false))
        expect(logError).toHaveBeenCalled()
    })
})
