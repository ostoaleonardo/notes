import { useContext } from 'react'

import { SettingsContext } from '@/shared/context/settings-context'

export const useSettings = () => useContext(SettingsContext)
