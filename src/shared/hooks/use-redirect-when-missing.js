import { useEffect, useEffectEvent } from 'react'
import { router } from 'expo-router'

import { useRecentNotes } from '@/shared/hooks/use-recent-notes'
import { getEditorPath } from '@/shared/utils/editor-path'

import { ROUTES } from '@/shared/constants/routes'

export function useRedirectWhenMissing({
    notes,
    loading,
    pathRef,
    runExclusive,
    isActive = () => true
}) {
    const { activeId } = useRecentNotes()

    const redirectIfMissing = useEffectEvent(() => {
        runExclusive(() => {
            if (!pathRef.current || !isActive()) return
            if (notes.some((note) => note.path === pathRef.current)) return

            const followed = activeId !== pathRef.current && notes.some((note) => note.path === activeId)
            router.replace(followed ? getEditorPath(activeId) : ROUTES.HOME)
        })
    })

    useEffect(() => {
        if (!loading) redirectIfMissing()
    }, [notes, loading, activeId])
}
