import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'

import {
    IMPORT_PICKER_TYPE,
    IMPORT_TOO_LARGE_ERROR,
    INTENT_IMPORT_SCHEME_PREFIX,
    MAX_IMPORT_BYTES
} from '@/shared/constants/import-limits'

const decoder = new TextDecoder()

export class ImportTooLargeError extends Error {
    constructor(size) {
        super(`${IMPORT_TOO_LARGE_ERROR}: ${size}`)
        this.name = 'ImportTooLargeError'
    }
}

const openHandle = (file) => {
    try {
        return file.open()
    } catch {
        return null
    }
}

const readBounded = async (handle) => {
    try {
        return await handle.readBytes(MAX_IMPORT_BYTES + 1)
    } finally {
        handle.close()
    }
}

const readBytes = async (file) => {
    const handle = openHandle(file)
    if (handle) return readBounded(handle)

    if (file.size > MAX_IMPORT_BYTES) throw new ImportTooLargeError(file.size)

    return file.bytes()
}

export const isIntentImportable = (url) => Boolean(url?.startsWith(INTENT_IMPORT_SCHEME_PREFIX))

export const readImportFile = async (uri) => {
    const file = new File(uri)
    const bytes = await readBytes(file)

    if (bytes.length > MAX_IMPORT_BYTES) throw new ImportTooLargeError(bytes.length)

    return { name: file.name, text: decoder.decode(bytes) }
}

export const pickImportFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: IMPORT_PICKER_TYPE })

    return result.canceled ? null : result.assets[0]
}
