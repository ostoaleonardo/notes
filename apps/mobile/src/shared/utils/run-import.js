import { attempt } from '@/shared/utils/attempt'
import { showImportError } from '@/shared/utils/show-import-error'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const runImport = async (task, t) => {
    const result = await attempt(task, { log: LOG_MESSAGES.ERROR_IMPORTING_MARKDOWN_FILE })

    if (result.error) showImportError(t, result.error)

    return result
}
