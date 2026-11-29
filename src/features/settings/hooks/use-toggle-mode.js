import { useContext } from 'react'

import { useStorage } from '@/shared/hooks/use-storage'
import { usePro } from '@/shared/hooks/use-pro'
import { ThemeContext } from '@/shared/context/theme-context'
import { isAccentAllowed } from '@/shared/utils/accent'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'

export function useToggleMode() {
    const {
        mode, setMode,
        accent, setAccent
    } = useContext(ThemeContext)

    const { pro } = usePro()
    const { setItem } = useStorage()

    const toggleMode = async (nextMode) => {
        await setItem(STORAGE_KEYS.THEME, nextMode)
        setMode(nextMode)
    }

    const toggleAccent = async (nextAccent) => {
        if (!isAccentAllowed(nextAccent, pro)) return

        await setItem(STORAGE_KEYS.ACCENT, nextAccent)
        setAccent(nextAccent)
    }

    return {
        mode, toggleMode,
        accent, toggleAccent
    }
}
