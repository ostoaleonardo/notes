import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { BYTES_PER_MEGABYTE } from '@/shared/constants/byte-units'
import { FileTooLargeError } from '@/shared/utils/read-bounded-text'

export const showImportError = (t, error) => {
    if (error instanceof FileTooLargeError) {
        showSnackbar(t('message.import.too_large', { max: error.limit / BYTES_PER_MEGABYTE }))
        return
    }

    showSnackbar(t('message.import.failed'))
}
