import { useTranslation } from 'react-i18next'

import { showSnackbar } from '@/ui/snackbar/snackbar-host'
import { attempt } from '@/shared/utils/attempt'

import { DUPLICATE_TITLE_ERROR } from '@/shared/constants/note-errors'

export function useTitleCommit({
    title,
    content,
    titleRef,
    busyRef,
    canCommit = () => true,
    duplicateMessage = 'notes.title_duplicated',
    setTitle,
    setContent,
    buildPayload,
    runExclusive,
    save,
    applySaved,
    beforeTitleBlur,
    onSaved
}) {
    const { t } = useTranslation()

    const commitTitle = (nextTitle, nextContent = content) => {
        const previousTitle = titleRef.current
        if (!canCommit() || !previousTitle || previousTitle === nextTitle) return

        titleRef.current = nextTitle

        runExclusive(async () => {
            const payload = buildPayload(nextTitle, nextContent)
            if (busyRef) busyRef.current = true

            const { error } = await attempt(async () => {
                const { content: savedContent, ...saved } = await save(payload, previousTitle)
                const rewritten = savedContent !== nextContent

                applySaved(saved)
                onSaved?.(savedContent)
                if (rewritten) setContent(savedContent)
            })

            if (busyRef) busyRef.current = false

            if (error) {
                if (error.code !== DUPLICATE_TITLE_ERROR) throw error

                setTitle(previousTitle)
                showSnackbar(t(duplicateMessage))
                titleRef.current = previousTitle
            }
        })
    }

    const onTitleBlur = () => {
        const trimmedTitle = title.trim()

        beforeTitleBlur?.(trimmedTitle)
        commitTitle(trimmedTitle)
    }

    const onRestoreVersion = (version) => {
        setTitle(version.title)
        setContent(version.content)
        commitTitle(version.title.trim(), version.content)
    }

    return { onTitleBlur, onRestoreVersion }
}
