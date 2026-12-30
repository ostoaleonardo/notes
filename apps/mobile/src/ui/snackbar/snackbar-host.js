import { useCallback, useMemo, useRef } from 'react'
import { StyleSheet } from 'react-native'
import { Snackbar, SnackbarHost } from '@expo/ui/jetpack-compose'
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeyboardState } from 'react-native-keyboard-controller'

import { ComposeHost } from '@/ui/compose-context'
import { paddingAround } from '@/ui/utils/compose-modifiers'
import { useBottomSpacing } from '@/ui/hooks/use-bottom-spacing'
import { useTheme } from '@/ui/hooks/use-theme'

import { SNACKBAR } from '@/ui/tokens/components'
import { FONTS } from '@notes/shared/tokens/theme'

let showMessage = null
let currentMessage = null

export const showSnackbar = (message) => {
    if (!showMessage || message === currentMessage) return

    currentMessage = message
    showMessage(message).finally(() => {
        if (currentMessage === message) currentMessage = null
    })
}

export const GlobalSnackbarHost = () => {
    const { colors } = useTheme()
    const { left, right } = useSafeAreaInsets()
    const height = useKeyboardState((state) => (state.isVisible ? state.height : 0))
    const bottom = useBottomSpacing()
    const ref = useRef(null)

    const register = useCallback((instance) => {
        ref.current = instance
        showMessage = instance
            ? (message) => instance.showSnackbar({ message })
            : null
    }, [])

    const modifiers = useMemo(() => [
        fillMaxWidth(),
        paddingAround(left, 0, right, bottom + height)
    ], [left, right, bottom, height])

    return (
        <ComposeHost
            matchContents={SNACKBAR.matchContents}
            style={styles.host}
        >
            <SnackbarHost ref={register}>
                <Snackbar
                    containerColor={colors.surface}
                    fontFamily={FONTS.azeretLight}
                    contentColor={colors.onBackground}
                    modifiers={modifiers}
                />
            </SnackbarHost>
        </ComposeHost>
    )
}

const styles = StyleSheet.create({
    host: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0
    }
})
