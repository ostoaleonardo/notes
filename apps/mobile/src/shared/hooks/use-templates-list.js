import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'

import { useMemoByDeps } from '@notes/shared/hooks/use-memo-by-deps'
import { useTemplates } from './use-templates'
import { subscribeTemplatesChanged } from '@/shared/utils/templates-events'
import { logError } from '@notes/shared/utils/log-error'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export function useTemplatesList(deps = [], { immediate = true } = {}) {
    const { listTemplates, listTemplateFolders } = useTemplates()
    const [templates, setTemplates] = useState([])
    const [folders, setFolders] = useState([])
    const [loading, setLoading] = useState(true)
    const mountedRef = useRef(true)
    const depsToken = useMemoByDeps(() => ({}), deps)

    useEffect(() => () => {
        mountedRef.current = false
    }, [])

    const refresh = useCallback(() => (
        Promise.all([listTemplates(), listTemplateFolders()])
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_LISTING_TEMPLATES, error)
                return null
            })
            .then((listed) => {
                if (!mountedRef.current) return

                if (listed) {
                    setTemplates(listed[0])
                    setFolders(listed[1])
                }

                setLoading(false)
            })
    ), [listTemplates, listTemplateFolders])

    const refreshNow = useEffectEvent(() => refresh())

    useEffect(() => subscribeTemplatesChanged(refresh), [refresh])

    useEffect(() => {
        if (immediate) refreshNow()
    }, [immediate, depsToken])

    return { templates, folders, loading, refresh }
}
