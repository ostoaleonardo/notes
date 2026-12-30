import { createContext, useEffect, useEffectEvent, useMemo, useRef } from 'react'
import { useColorScheme, View } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import * as SystemUI from 'expo-system-ui'

import { usePro } from '@/shared/hooks/use-pro'
import { useSetting } from '@/shared/hooks/use-setting'
import { ThemeContext as UiThemeContext } from '@/ui/context/theme-context'

import { revertAccentOnProRevoke } from '@/shared/utils/accent'
import { getReadableAccent } from '@/shared/utils/accent-contrast'

import { THEMES, ACCENT_COLORS } from '@notes/shared/constants/themes'
import { FREE_ACCENT, THEME_MODES } from '@/shared/constants/theme-options'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export const ThemeContext = createContext()

const buildTheme = (themeName, themeAccent) => {
    const { colors } = THEMES[themeName]
    const { background, onBackground } = themeAccent === FREE_ACCENT
        ? { background: colors.onBackground, onBackground: colors.background }
        : ACCENT_COLORS[themeAccent]

    return {
        ...THEMES[themeName],
        colors: {
            ...colors,
            tertiary: background,
            onTertiary: onBackground,
            accentText: getReadableAccent({
                accent: background,
                surfaces: [colors.background, colors.surface, colors.surfaceVariant],
                toward: colors.onBackground
            })
        }
    }
}

export const ThemeProvider = ({ children }) => {
    const colorScheme = useColorScheme()
    const { pro } = usePro()

    const [mode, setMode] = useSetting(SETTING_KEYS.THEME)
    const [accent, setAccent] = useSetting(SETTING_KEYS.ACCENT)
    const proRef = useRef(false)

    const name = mode !== THEME_MODES.SYSTEM ? mode : colorScheme
    const theme = useMemo(() => (
        accent && name ? buildTheme(name, accent) : THEMES[name]
    ), [name, accent])

    const revertAccentIfNeeded = useEffectEvent((nextPro) => {
        const nextAccent = revertAccentOnProRevoke(proRef.current, nextPro, accent)

        if (nextAccent !== accent) setAccent(nextAccent)

        proRef.current = nextPro
    })

    useEffect(() => {
        revertAccentIfNeeded(pro)
    }, [pro])

    const backgroundColor = theme?.colors?.background

    useEffect(() => {
        if (backgroundColor) SystemUI.setBackgroundColorAsync(backgroundColor)
    }, [backgroundColor])

    const value = useMemo(() => ({
        mode,
        setMode,
        name,
        theme,
        accent,
        setAccent
    }), [mode, setMode, name, theme, accent, setAccent])

    return (
        <ThemeContext.Provider value={value}>
            <UiThemeContext.Provider value={theme}>
                <View style={{ flex: 1 }}>
                    {children}
                </View>
            </UiThemeContext.Provider>
            <StatusBar style={name === THEME_MODES.LIGHT ? THEME_MODES.DARK : THEME_MODES.LIGHT} />
        </ThemeContext.Provider>
    )
}
