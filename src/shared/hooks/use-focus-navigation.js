import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'

import { connectionQueries } from '@/shared/utils/connection-engine'
import { ROOT_ENTITY, resolveTrail } from '@/shared/utils/connection-entity'
import { paginate } from '@/shared/utils/focus-navigation'
import { INITIAL_FOCUS_STATE, focusReducer } from '@/shared/utils/focus-state'
import { logError } from '@/shared/utils/log-error'

import { FOCUS, FOCUS_ACTIONS } from '@/shared/constants/connections'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

const INITIAL_VIEW = { trail: [ROOT_ENTITY], all: [], ready: false }

export function useFocusNavigation(source) {
    const [state, dispatch] = useReducer(focusReducer, INITIAL_FOCUS_STATE)
    const [view, setView] = useState(INITIAL_VIEW)
    const { repositoryId, version } = source

    useEffect(() => {
        if (!repositoryId || !version) return undefined

        let cancelled = false

        const load = async () => {
            const found = await connectionQueries.cards(repositoryId, state.trail)
            const trail = resolveTrail(state.trail, found)
            const all = await connectionQueries.satellites(repositoryId, trail[trail.length - 1])

            if (!cancelled) setView({ trail, all, ready: true })
        }

        load().catch((error) => logError(LOG_MESSAGES.ERROR_CONNECTIONS_QUERY, error))

        return () => { cancelled = true }
    }, [repositoryId, version, state.trail])

    const { trail, all, ready } = view
    const focus = trail[trail.length - 1]

    const { items, page, pages } = useMemo(() => (
        paginate(all, state.page, FOCUS.pageSize)
    ), [all, state.page])

    const enter = useCallback((entity) => {
        dispatch({ type: FOCUS_ACTIONS.ENTER, entity })
    }, [])

    const up = useCallback(() => dispatch({ type: FOCUS_ACTIONS.UP }), [])

    const jump = useCallback((index) => dispatch({ type: FOCUS_ACTIONS.JUMP, index }), [])

    const setOrigin = useCallback((entity) => {
        dispatch({ type: FOCUS_ACTIONS.ORIGIN, entity })
    }, [])

    const turnPage = useCallback((delta) => {
        dispatch({ type: FOCUS_ACTIONS.PAGE, page: Math.min(Math.max(page + delta, 0), pages - 1) })
    }, [page, pages])

    return { trail, focus, ready, satellites: items, page, pages, enter, up, jump, setOrigin, turnPage }
}
