import { useCallback } from 'react'

import { useSettings } from '@/shared/hooks/use-settings'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export function useSearchOptions() {
    const { values, setSetting } = useSettings()

    const sort = values[SETTING_KEYS.SEARCH_SORT]
    const matchCase = values[SETTING_KEYS.SEARCH_MATCH_CASE]
    const moreContext = values[SETTING_KEYS.SEARCH_MORE_CONTEXT]

    const onChangeSort = useCallback((next) => {
        setSetting(SETTING_KEYS.SEARCH_SORT, next)
    }, [setSetting])

    const onSetMatchCase = useCallback((next) => {
        setSetting(SETTING_KEYS.SEARCH_MATCH_CASE, next)
    }, [setSetting])

    const onToggleMatchCase = useCallback(() => {
        setSetting(SETTING_KEYS.SEARCH_MATCH_CASE, !matchCase)
    }, [setSetting, matchCase])

    const onToggleMoreContext = useCallback(() => {
        setSetting(SETTING_KEYS.SEARCH_MORE_CONTEXT, !moreContext)
    }, [setSetting, moreContext])

    return {
        sort,
        matchCase,
        moreContext,
        onChangeSort,
        onSetMatchCase,
        onToggleMatchCase,
        onToggleMoreContext
    }
}
