import { useMemo, useState } from 'react'

import { useDailyNoteSettings } from '@/shared/hooks/use-daily-note-settings'
import { useLanguage } from '@/shared/hooks/use-language'
import { findAdjacentDailyNote } from '@/shared/utils/daily-note'

import { DAILY_DIRECTIONS } from '@/shared/constants/daily-note'

export const useAdjacentDailyNotes = ({ requested, notes, current }) => {
    const { currentLanguage } = useLanguage()
    const { settings: { format } } = useDailyNoteSettings()
    const [needed, setNeeded] = useState(requested)

    if (requested && !needed) setNeeded(true)

    const previousDaily = useMemo(
        () => (needed ? findAdjacentDailyNote(notes, current, DAILY_DIRECTIONS.PREVIOUS, format, currentLanguage) : null),
        [needed, notes, current, format, currentLanguage]
    )
    const nextDaily = useMemo(
        () => (needed ? findAdjacentDailyNote(notes, current, DAILY_DIRECTIONS.NEXT, format, currentLanguage) : null),
        [needed, notes, current, format, currentLanguage]
    )

    return { previousDaily, nextDaily }
}
