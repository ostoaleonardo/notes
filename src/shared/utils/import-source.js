import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'

import {
    IMPORT_PICKER_TYPE,
    IMPORT_TOO_LARGE_ERROR,
    INTENT_IMPORT_SCHEME_PREFIX,
    MAX_IMPORT_BYTES
} from '@/shared/constants/import-limits'

export const isIntentImportable = (url) => Boolean(url?.startsWith(INTENT_IMPORT_SCHEME_PREFIX))

export const readImportFile = async (uri) => {
    const file = new File(uri)

    if (file.size > MAX_IMPORT_BYTES) throw new Error(`${IMPORT_TOO_LARGE_ERROR}: ${file.size}`)

    return { name: file.name, text: await file.text() }
}

export const pickImportFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: IMPORT_PICKER_TYPE })

    return result.canceled ? null : result.assets[0]
}
