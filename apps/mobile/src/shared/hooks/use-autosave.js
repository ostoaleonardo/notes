import { useCallback, useEffect, useEffectEvent } from 'react'
import { useTranslation } from 'react-i18next'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'
import { useExclusiveQueue } from './use-exclusive-queue'
import { useMemoByDeps } from '@notes/shared/hooks/use-memo-by-deps'
import { useTimer } from './use-timer'

import { AUTOSAVE_DELAY } from '@/shared/constants/debounce'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { logError } from '@notes/shared/utils/log-error'

export function useAutosave(
    onSave, deps, { delay = AUTOSAVE_DELAY, skip = false } = {}
) {
    const { t } = useTranslation()
    const { runExclusive } = useExclusiveQueue()
    const { schedule, cancel, isPending } = useTimer({ cancelOnUnmount: false })

    const onSaveRef = useLatestRef(onSave)

    const depsToken = useMemoByDeps(() => ({}), deps)

    const save = useCallback(async () => {
        try {
            await runExclusive(onSaveRef.current)
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_AUTOSAVING_NOTE, error)
            showSnackbar(t('notes.save_failed'))
        }
    }, [runExclusive, onSaveRef, t])

    useEffect(() => {
        if (skip) {
            cancel()
            return
        }

        schedule(save, delay)
    }, [
        skip,
        delay,
        save,
        depsToken,
        schedule,
        cancel
    ])

    const saveOnUnmount = useEffectEvent(() => {
        if (!isPending()) return

        cancel()
        save()
    })

    useEffect(() => () => saveOnUnmount(), [])

    const flush = useCallback(async () => {
        cancel()
        await save()
    }, [cancel, save])

    return { flush, runExclusive }
}
