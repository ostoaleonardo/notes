import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Typography } from '@/ui/typography'
import { useTheme } from '@/ui/hooks/use-theme'

import { SIZE, SPACING } from '@notes/shared/tokens/theme'

export const AppBarHeader = ({
    leading,
    title = '',
    trailing
}) => {
    const { colors } = useTheme()
    const { top } = useSafeAreaInsets()

    return (
        <View
            style={[
                styles.container,
                { paddingTop: top, height: SIZE.xxl + top, backgroundColor: colors.background }
            ]}
        >
            {leading}

            <Typography
                heading
                numberOfLines={1}
                variant='titleLarge'
                styleProps={leading ? styles.title : styles.inset}
            >
                {title}
            </Typography>

            {trailing}
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.xxs
    },
    title: {
        flex: 1
    },
    inset: {
        flex: 1,
        paddingStart: SPACING.lg - SPACING.xxs
    }
})
