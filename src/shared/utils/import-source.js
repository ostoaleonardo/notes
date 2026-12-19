import * as DocumentPicker from 'expo-document-picker'
import { File } from 'expo-file-system'

import {
    IMPORT_PICKER_TYPE,
    INTENT_IMPORT_SCHEME_PREFIX,
    MAX_IMPORT_BYTES
} from '@/shared/constants/import-limits'

import { readBoundedText } from '@/shared/utils/read-bounded-text'

export const isIntentImportable = (url) => Boolean(url?.startsWith(INTENT_IMPORT_SCHEME_PREFIX))

export const readImportFile = async (uri) => {
    const file = new File(uri)

    return { name: file.name, text: await readBoundedText(file, MAX_IMPORT_BYTES) }
}

export const pickImportFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: IMPORT_PICKER_TYPE })

    return result.canceled ? null : result.assets[0]
}
