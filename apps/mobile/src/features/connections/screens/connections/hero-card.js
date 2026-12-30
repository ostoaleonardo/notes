import { memo } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { CircularProgressIndicator } from '@/ui/circular-progress-indicator'
import { Typography } from '@/ui/typography'
import { useTheme } from '@/ui/hooks/use-theme'

import { SUMMARY_CARD } from '@/shared/constants/connections'
import { RADIUS, SPACING } from '@notes/shared/constants/theme'

export const HeroCard = memo(({
    progress,
    value,
    valueSize = SUMMARY_CARD.heroTextSize,
    title,
    testID,
    accessibilityLabel,
    onPress,
    children
}) => {
    const { colors } = useTheme()

    return (
        <Pressable
            testID={testID}
            disabled={!onPress}
            accessibilityRole={onPress ? 'button' : undefined}
            accessibilityLabel={accessibilityLabel}
            onPress={onPress}
            style={[styles.card, { backgroundColor: colors.surface }]}
        >
            <CircularProgressIndicator
                size={SUMMARY_CARD.heroRing}
                stroke={SUMMARY_CARD.heroStroke}
                progress={progress}
            >
                <Typography heading fontSize={valueSize}>
                    {value}
                </Typography>
            </CircularProgressIndicator>

            <View style={styles.text}>
                <Typography heading fontSize={SUMMARY_CARD.heroTitleSize}>
                    {title}
                </Typography>
                {children}
            </View>
        </Pressable>
    )
})

const styles = StyleSheet.create({
    card: {
        gap: SPACING.xl,
        padding: SPACING.xl,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: RADIUS.xl
    },
    text: {
        flex: 1,
        gap: SPACING.xs
    }
})
