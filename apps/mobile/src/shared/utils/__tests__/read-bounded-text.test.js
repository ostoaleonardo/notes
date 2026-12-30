import { FileEncodingError, FileTooLargeError, readBoundedText } from '../read-bounded-text'

const LIMIT = 8

const bytesOf = (length) => new Uint8Array(length).fill(97)

const handleOf = (bytes) => ({
    readBytes: jest.fn(async (length) => bytes.slice(0, length)),
    close: jest.fn()
})

const fileOf = ({ size, handle, bytes = bytesOf(4) }) => ({
    size,
    open: jest.fn(() => {
        if (!handle) throw new Error('no random access')
        return handle
    }),
    bytes: jest.fn(async () => bytes)
})

describe('read bounded text', () => {
    test('returns the decoded text of a file within the limit', async () => {
        const file = fileOf({ handle: handleOf(bytesOf(4)) })

        expect(await readBoundedText(file, LIMIT)).toBe('aaaa')
    })

    test('accepts a file of exactly the limit', async () => {
        const file = fileOf({ handle: handleOf(bytesOf(LIMIT)) })

        expect(await readBoundedText(file, LIMIT)).toHaveLength(LIMIT)
    })

    test('rejects a file one byte over the limit even when its reported size is zero', async () => {
        const file = fileOf({ size: 0, handle: handleOf(bytesOf(LIMIT + 1)) })

        await expect(readBoundedText(file, LIMIT)).rejects.toBeInstanceOf(FileTooLargeError)
    })

    test('reads at most one byte past the limit', async () => {
        const handle = handleOf(bytesOf(LIMIT + 10))

        await readBoundedText(fileOf({ handle }), LIMIT).catch(() => null)

        expect(handle.readBytes).toHaveBeenCalledWith(LIMIT + 1)
    })

    test('closes the handle after reading', async () => {
        const handle = handleOf(bytesOf(4))

        await readBoundedText(fileOf({ handle }), LIMIT)

        expect(handle.close).toHaveBeenCalled()
    })

    test('closes the handle when the read fails', async () => {
        const handle = { readBytes: jest.fn().mockRejectedValue(new Error('io')), close: jest.fn() }

        await readBoundedText(fileOf({ handle }), LIMIT).catch(() => null)

        expect(handle.close).toHaveBeenCalled()
    })

    test('carries the limit in the error', async () => {
        const file = fileOf({ handle: handleOf(bytesOf(LIMIT + 1)) })

        await expect(readBoundedText(file, LIMIT)).rejects.toMatchObject({ limit: LIMIT })
    })

    test('uses the reported size when the provider has no random access', async () => {
        const file = fileOf({ size: LIMIT + 1 })

        await expect(readBoundedText(file, LIMIT)).rejects.toBeInstanceOf(FileTooLargeError)
    })

    test('reads the whole file when the provider has no random access and it fits', async () => {
        const file = fileOf({ size: 4 })

        expect(await readBoundedText(file, LIMIT)).toBe('aaaa')
    })

    test('rejects bytes that are not valid utf-8', async () => {
        const file = fileOf({ handle: handleOf(new Uint8Array([99, 97, 102, 233])) })

        await expect(readBoundedText(file, LIMIT)).rejects.toBeInstanceOf(FileEncodingError)
    })

    test('decodes multibyte utf-8 text', async () => {
        const file = fileOf({ handle: handleOf(new TextEncoder().encode('café')) })

        expect(await readBoundedText(file, LIMIT)).toBe('café')
    })
})
