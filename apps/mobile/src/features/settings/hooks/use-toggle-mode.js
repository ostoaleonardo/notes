import { useContext } from 'react'

import { usePro } from '@/shared/hooks/use-pro'
import { ThemeContext } from '@/shared/context/theme-context'
import { isAccentAllowed } from '@/shared/utils/accent'

export function useToggleMode() {
    const {
        mode, setMode,
        accent, setAccent
    } = useContext(ThemeContext)

    const { pro } = usePro()

    const toggleAccent = (nextAccent) => {
        if (isAccentAllowed(nextAccent, pro)) setAccent(nextAccent)
    }

    return {
        mode, toggleMode: setMode,
        accent, toggleAccent
    }
}
