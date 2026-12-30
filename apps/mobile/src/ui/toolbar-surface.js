import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { BlurView } from 'expo-blur'

import { useBlurTarget } from '@/ui/blur/blur-target'
import { useBottomSpacing } from '@/ui/hooks/use-bottom-spacing'
import { useTheme } from '@/ui/hooks/use-theme'

import { TINT } from '@notes/shared/tokens/transparent'
import { BLUR, BORDER_WIDTH, RADIUS, SPACING } from '@notes/shared/tokens/theme'

export const ToolbarSurface = ({ children }) => {
    const { colors, dark } = useTheme()
    const { width } = useWindowDimensions()
    const bottomSpacing = useBottomSpacing()

    const blurTarget = useBlurTarget()

    return (
        <View
            pointerEvents='box-none'
            style={styles.overlay}
        >
            <BlurView
                blurTarget={blurTarget ?? undefined}
                blurMethod={BLUR.method}
                intensity={BLUR.intensity}
                tint={dark ? 'systemChromeMaterialDark' : 'light'}
                style={[
                    styles.surface, {
                        maxWidth: width - SPACING.xxl,
                        backgroundColor: colors.surface,
                        borderColor: colors.onBackground + TINT.border,
                        marginBottom: bottomSpacing
                    }
                ]}
            >
                {children}
            </BlurView>
        </View>
    )
}

const styles = StyleSheet.create({
    overlay: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center'
    },
    surface: {
        overflow: 'hidden',
        borderRadius: RADIUS.full,
        borderWidth: BORDER_WIDTH.thin,
        padding: SPACING.xxxs
    }
})
