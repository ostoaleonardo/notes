import { useCallback, useEffect, useReducer, useState } from 'react'

import { connectionQueries } from '@/shared/utils/connection-engine'
import { ROOT_ENTITY, resolveTrail } from '@/shared/utils/connection-entity'
import { INITIAL_FOCUS_STATE, focusReducer } from '@/shared/utils/focus-state'
import { logError } from '@notes/shared/utils/log-error'

import { FOCUS, FOCUS_ACTIONS } from '@/shared/constants/connections'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

const INITIAL_VIEW = { trail: [ROOT_ENTITY], items: [], total: 0, page: 0, ready: false }

export function useFocusNavigation(source) {
    const [state, dispatch] = useReducer(focusReducer, INITIAL_FOCUS_STATE)
    const [view, setView] = useState(INITIAL_VIEW)
    const { repositoryId, version } = source

    useEffect(() => {
        if (!repositoryId || !version) return undefined

        let cancelled = false

        const load = async () => {
            const existing = await connectionQueries.cards(repositoryId, state.trail)
            const trail = resolveTrail(state.trail, existing)
            const found = await connectionQueries.satellites(
                repositoryId,
                trail[trail.length - 1],
                state.page,
                FOCUS.pageSize
            )

            if (!cancelled) setView({ trail, ...found, ready: true })
        }

        load().catch((error) => logError(LOG_MESSAGES.ERROR_CONNECTIONS_QUERY, error))

        return () => { cancelled = true }
    }, [repositoryId, version, state.trail, state.page])

    const { trail, items, total, page, ready } = view
    const focus = trail[trail.length - 1]
    const pages = Math.max(1, Math.ceil(total / FOCUS.pageSize))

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
