import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { defaultOf } from '@notes/shared/constants/state-schema-values'

export const THEME_MODES = {
    LIGHT: 'light',
    DARK: 'dark',
    SYSTEM: 'system'
}
export const THEME_OPTIONS = [THEME_MODES.LIGHT, THEME_MODES.DARK, THEME_MODES.SYSTEM]
export const ACCENT_OPTIONS = ['red', 'yellow', 'blue']
export const FREE_ACCENT = defaultOf(STATE_FILES.APPEARANCE, 'accent')
