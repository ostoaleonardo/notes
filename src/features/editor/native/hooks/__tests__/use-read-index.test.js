import { renderHook } from '@testing-library/react-native'

import { useReadIndex } from '../use-read-index'
import { VIRTUAL_READ_MIN_CHARS } from '../../constants/virtual-read'

const mockScan = jest.fn()

jest.mock('@/shared/hooks/use-file-storage', () => ({
    useFileStorage: () => ({ scanTextBlocks: (...args) => mockScan(...args) })
}))

jest.mock('../../utils/read-index-cache', () => ({
    loadReadIndex: (text, scan) => scan(text, 1, 2)
}))

const big = 'x'.repeat(VIRTUAL_READ_MIN_CHARS)
const report = (length = 5) => ({
    version: 1,
    bodyStart: 0,
    blocks: {
        starts: [0],
        lengths: [length],
        firstLines: [0],
        lineCounts: [1],
        forced: [],
        useCounts: [0],
        uses: []
    },
    definitions: { starts: [], lengths: [], footnote: [] },
    footnotes: { labels: [], references: [], firstBlocks: [] },
    headings: { levels: [], texts: [], blocks: [] }
})

beforeEach(() => {
    jest.clearAllMocks()
    mockScan.mockResolvedValue(report())
})

const setup = (props) => renderHook((current) => useReadIndex(current), { initialProps: props })

describe('read index of a large note', () => {
    test('scans a large note while reading and exposes its blocks', async () => {
        const { result } = await setup({ value: big, enabled: true })

        expect(mockScan).toHaveBeenCalledWith(big, expect.any(Number), expect.any(Number))
        expect(result.current.virtual).toBe(true)
        expect(result.current.readIndex.blocks.starts).toHaveLength(1)
    })

    test('does not scan a small note', async () => {
        const { result } = await setup({ value: 'small', enabled: true })

        expect(mockScan).not.toHaveBeenCalled()
        expect(result.current.virtual).toBe(false)
        expect(result.current.readIndex).toBeNull()
    })

    test('does not scan when reading is not enabled', async () => {
        const { result } = await setup({ value: big, enabled: false })

        expect(mockScan).not.toHaveBeenCalled()
        expect(result.current.virtual).toBe(false)
    })

    test('falls back to the plain reader when the scan fails', async () => {
        mockScan.mockRejectedValue(new Error('boom'))

        const { result } = await setup({ value: big, enabled: true })

        expect(result.current.virtual).toBe(false)
    })

    test('keeps the same index and bumps the version when only the text changed', async () => {
        const { result, rerender } = await setup({ value: big, enabled: true })
        const first = result.current.readIndex
        const version = result.current.readVersion

        await rerender({ value: big.replace('x', 'y'), enabled: true })

        expect(result.current.readIndex).toBe(first)
        expect(result.current.readVersion).toBeGreaterThan(version)
    })

    test('replaces the index when the block boundaries moved', async () => {
        const { result, rerender } = await setup({ value: big, enabled: true })
        const first = result.current.readIndex
        mockScan.mockResolvedValue(report(9))

        await rerender({ value: `${big}more`, enabled: true })

        expect(result.current.readIndex).not.toBe(first)
    })
})
