import { FILE_TOO_LARGE_ERROR } from '@/shared/constants/bounded-read'

const decoder = new TextDecoder()

export class FileTooLargeError extends Error {
    constructor(limit) {
        super(`${FILE_TOO_LARGE_ERROR}: limit ${limit}`)
        this.name = 'FileTooLargeError'
        this.limit = limit
    }
}

const openHandle = (file) => {
    try {
        return file.open()
    } catch {
        return null
    }
}

const readThroughHandle = async (handle, maxBytes) => {
    try {
        return await handle.readBytes(maxBytes + 1)
    } finally {
        handle.close()
    }
}

const readBytes = async (file, maxBytes) => {
    const handle = openHandle(file)
    if (handle) return readThroughHandle(handle, maxBytes)

    if (file.size > maxBytes) throw new FileTooLargeError(maxBytes)

    return file.bytes()
}

export const readBoundedText = async (file, maxBytes) => {
    const bytes = await readBytes(file, maxBytes)

    if (bytes.length > maxBytes) throw new FileTooLargeError(maxBytes)

    return decoder.decode(bytes)
}
