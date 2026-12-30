import sources from './import-sources.json'
import { BYTES_PER_MEGABYTE } from './byte-units'

const MAX_IMPORT_MEGABYTES = 5
export const MAX_IMPORT_BYTES = MAX_IMPORT_MEGABYTES * BYTES_PER_MEGABYTE
export const IMPORT_PICKER_TYPE = '*/*'
export const INTENT_IMPORT_SCHEME_PREFIX = `${sources.intentScheme}://`
