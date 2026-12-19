import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { MAX_IMPORT_MEGABYTES } from '@/shared/constants/import-limits'
import { ImportTooLargeError } from '@/shared/utils/import-source'

export const showImportError = (t, error) => {
    if (error instanceof ImportTooLargeError) {
        showSnackbar(t('message.import.too_large', { max: MAX_IMPORT_MEGABYTES }))
        return
    }

    showSnackbar(t('message.import.failed'))
}
