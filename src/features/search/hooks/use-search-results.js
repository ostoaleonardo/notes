import { useCallback, useEffect, useRef, useState } from 'react'

import { bootMark } from '@/shared/utils/boot-mark'
import { logError } from '@/shared/utils/log-error'
import { nativeSearch } from '@/shared/utils/native-search'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { SEARCH_COUNT_INTERVAL_MS, SEARCH_PAGE_SIZE } from '@/shared/constants/search-index'

const NO_MATCHES = []
const NO_PROGRESS = null
const IDLE = {
    results: NO_MATCHES,
    count: 0,
    done: true,
    scanning: false,
    progress: NO_PROGRESS,
    settledAst: null
}

const toFraction = ({ scanned, total }) => (total > 0 ? scanned / total : NO_PROGRESS)

const shownResults = (session) => {
    const shown = Math.min(session.limit, session.matches.length)
    if (session.results.length < shown) session.results = session.matches.slice(0, shown)

    return session.results
}

const snapshot = (session, scanning, progress) => ({
    results: shownResults(session),
    count: session.matches.length,
    done: session.done,
    scanning,
    progress,
    settledAst: session.ast
})

export function useSearchResults({
    enabled,
    ast,
    notes,
    folderPathByNote,
    pinned,
    matchCase,
    sort
}) {
    const [state, setState] = useState(IDLE)
    const sessionRef = useRef(null)

    const finish = useCallback((session) => {
        session.done = true
        setState(snapshot(session, false, NO_PROGRESS))
    }, [])

    const scan = useCallback(async (session) => {
        if (session.running || session.done || !session.cursor) return

        session.running = true
        setState((current) => ({ ...current, scanning: true }))

        const publish = (batch, progress) => {
            if (session.cancelled) return

            const shown = session.results
            session.matches.push(...batch)

            const now = Date.now()
            if (shownResults(session) === shown && now - session.publishedAt < SEARCH_COUNT_INTERVAL_MS) return

            session.publishedAt = now
            setState(snapshot(session, true, toFraction(progress)))
        }

        try {
            const result = await session.cursor.next(Infinity, publish)
            if (!result || session.cancelled) return

            session.done = result.done

            if (!session.reported) {
                session.reported = true
                bootMark(BOOT_MARKS.SEARCH_FIRST_PAGE, {
                    matches: session.matches.length,
                    done: result.done,
                    ms: Date.now() - session.startedAt
                })
            }

            setState(snapshot(session, false, NO_PROGRESS))
        } catch (error) {
            if (session.cancelled) return

            logError(LOG_MESSAGES.ERROR_SEARCHING_INDEX, error)
            finish(session)
        } finally {
            session.running = false
        }
    }, [finish])

    const loadMore = useCallback(() => {
        const session = sessionRef.current
        if (!session || session.cancelled || session.limit >= session.matches.length) return

        session.limit += SEARCH_PAGE_SIZE
        const results = shownResults(session)
        setState((current) => ({ ...current, results }))
    }, [])

    useEffect(() => {
        if (!enabled) {
            sessionRef.current = null
            return undefined
        }

        const session = {
            ast,
            cancelled: false,
            running: false,
            done: false,
            matches: [],
            results: NO_MATCHES,
            limit: SEARCH_PAGE_SIZE,
            publishedAt: 0,
            cursor: null,
            reported: false,
            startedAt: Date.now()
        }

        const begin = async () => {
            try {
                const cursor = await nativeSearch.open({
                    ast,
                    notes,
                    folderPathByNote,
                    pinned,
                    matchCase,
                    sort,
                    isCancelled: () => session.cancelled
                })

                if (session.cancelled) {
                    cursor?.close()
                    return
                }

                if (!cursor) {
                    finish(session)
                    return
                }

                session.cursor = cursor
            } catch (error) {
                if (session.cancelled) return

                logError(LOG_MESSAGES.ERROR_SEARCHING_INDEX, error)
                finish(session)
                return
            }

            scan(session)
        }

        sessionRef.current = session
        begin()

        return () => {
            session.cancelled = true
            session.cursor?.close()
        }
    }, [enabled, ast, notes, folderPathByNote, pinned, matchCase, sort, scan, finish])

    const current = enabled ? state : IDLE
    const loading = enabled && current.settledAst !== ast

    return {
        results: loading ? NO_MATCHES : current.results,
        count: loading ? 0 : current.count,
        done: current.done,
        scanning: current.scanning,
        progress: current.progress,
        loading,
        loadMore
    }
}
