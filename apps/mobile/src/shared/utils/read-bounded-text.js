import {
    FILE_ENCODING_ERROR,
    FILE_TOO_LARGE_ERROR,
    TEXT_ENCODING
} from '@/shared/constants/bounded-read'

const decoder = new TextDecoder(TEXT_ENCODING, { fatal: true })

export class FileTooLargeError extends Error {
    constructor(limit) {
        super(`${FILE_TOO_LARGE_ERROR}: limit ${limit}`)
        this.name = 'FileTooLargeError'
        this.limit = limit
    }
}

export class FileEncodingError extends Error {
    constructor() {
        super(FILE_ENCODING_ERROR)
        this.name = 'FileEncodingError'
    }
}

const decode = (bytes) => {
    try {
        return decoder.decode(bytes)
    } catch {
        throw new FileEncodingError()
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

    return decode(bytes)
}
