import { useMemo } from 'react'
import { Text } from '@expo/ui/jetpack-compose'

import { FONTS, FONT_SIZE } from '@notes/shared/tokens/theme'
import { TINT } from '@notes/shared/tokens/transparent'
import { useTheme } from '@/ui/hooks/use-theme'

const TONES = {
    primary: '',
    secondary: TINT.label,
    tertiary: TINT.placeholder
}

export const DialogText = ({
    children,
    tone = 'primary',
    bold = false,
    small = false
}) => {
    const { colors } = useTheme()

    const style = useMemo(() => ({
        fontFamily: bold ? FONTS.azeretMedium : FONTS.azeretLight,
        fontSize: small ? FONT_SIZE.sm : undefined
    }), [bold, small])

    return (
        <Text color={colors.onBackground + TONES[tone]} style={style}>
            {children}
        </Text>
    )
}
