import { useEffect, useState } from 'react'

import { noteBodies } from '@/shared/utils/note-body'
import { logError } from '@notes/shared/utils/log-error'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

const NO_BODIES = new Map()

export const useNoteBodies = (notes, loader = noteBodies) => {
    const [bodies, setBodies] = useState(NO_BODIES)

    useEffect(() => {
        let cancelled = false

        loader.load(notes)
            .then((loaded) => {
                if (!cancelled) setBodies(loaded)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_LOADING_NOTE_BODIES, error))

        return () => { cancelled = true }
    }, [notes, loader])

    return bodies
}
