import { useContext } from 'react'

import { DailyNoteSettingsContext } from '@/shared/context/daily-note-settings-context'

export const useDailyNoteSettings = () => useContext(DailyNoteSettingsContext)
