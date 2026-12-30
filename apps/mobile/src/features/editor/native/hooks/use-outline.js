import { useEffect, useState } from 'react'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { logError } from '@notes/shared/utils/log-error'
import { loadOutline } from '../utils/load-outline'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const useOutline = (content) => {
    const { listHeadings } = useFileStorage()
    const [outline, setOutline] = useState(null)

    useEffect(() => {
        let cancelled = false

        loadOutline(listHeadings, content)
            .then((loaded) => {
                if (!cancelled) setOutline(loaded)
            })
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_LISTING_HEADINGS, error)
                if (!cancelled) setOutline([])
            })

        return () => {
            cancelled = true
        }
    }, [content, listHeadings])

    return outline
}
