import { loadReadIndex, prefetchReadIndex } from '../read-index-cache'
import { VIRTUAL_READ_MIN_CHARS } from '../../constants/virtual-read'

const large = (letter) => letter.repeat(VIRTUAL_READ_MIN_CHARS)

const scanner = () => jest.fn().mockResolvedValue({ blocks: [] })

describe('read index cache', () => {
    test('scans a large note ahead of the reader', async () => {
        const scan = scanner()

        prefetchReadIndex(large('a'), scan)

        expect(scan).toHaveBeenCalledTimes(1)
    })

    test('does not scan a small note ahead of the reader', () => {
        const scan = scanner()

        prefetchReadIndex('small', scan)

        expect(scan).not.toHaveBeenCalled()
    })

    test('hands the reader the scan that was started ahead', async () => {
        const scan = scanner()

        prefetchReadIndex(large('b'), scan)
        await loadReadIndex(large('b'), scan)

        expect(scan).toHaveBeenCalledTimes(1)
    })

    test('scans again when the text is not the one prefetched', async () => {
        const scan = scanner()

        prefetchReadIndex(large('c'), scan)
        await loadReadIndex(large('d'), scan)

        expect(scan).toHaveBeenCalledTimes(2)
    })

    test('scans again after a failed scan', async () => {
        const scan = jest.fn()
            .mockRejectedValueOnce(new Error('failed'))
            .mockResolvedValueOnce({ blocks: [] })

        await loadReadIndex(large('e'), scan).catch(() => {})
        await loadReadIndex(large('e'), scan)

        expect(scan).toHaveBeenCalledTimes(2)
    })
})
