import sources from './import-sources.json'

const BYTES_PER_MEGABYTE = 1024 * 1024

export const MAX_IMPORT_MEGABYTES = 5
export const MAX_IMPORT_BYTES = MAX_IMPORT_MEGABYTES * BYTES_PER_MEGABYTE
export const IMPORT_TOO_LARGE_ERROR = 'import file is too large'
export const IMPORT_PICKER_TYPE = '*/*'
export const INTENT_IMPORT_SCHEME_PREFIX = `${sources.intentScheme}://`
