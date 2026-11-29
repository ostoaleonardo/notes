import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'

import { useMemoByDeps } from './use-memo-by-deps'
import { useTemplates } from './use-templates'
import { subscribeTemplatesChanged } from '@/shared/utils/templates-events'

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
        Promise.all([listTemplates(), listTemplateFolders()]).then(([result, folderPaths]) => {
            if (!mountedRef.current) return

            setTemplates(result)
            setFolders(folderPaths)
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
