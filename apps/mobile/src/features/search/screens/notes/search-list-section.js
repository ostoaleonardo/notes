import { StyleSheet, View } from 'react-native'

import { Section } from '@/ui/section'
import { ListItem } from '@/ui/list-item'
import { useTheme } from '@/ui/hooks/use-theme'

import { ICON_SIZE, SPACING } from '@notes/shared/constants/theme'

export const SearchListSection = ({
    title,
    items,
    keyExtractor,
    icon,
    getLabel,
    onSelect,
    getTrailingAction
}) => {
    const { colors } = useTheme()

    if (items.length === 0) return null

    return (
        <Section
            title={title}
            contentStyle={styles.items}
        >
            {items.map((item) => (
                <View key={keyExtractor(item)} style={styles.row}>
                    <ListItem
                        uppercase={false}
                        title={getLabel(item)}
                        background={colors.surfaceVariant}
                        onPress={() => onSelect(item)}
                        trailingIcon={getTrailingAction ? undefined : icon}
                        trailingIconSize={ICON_SIZE.lg}
                        trailingAction={getTrailingAction?.(item)}
                    />
                </View>
            ))}
        </Section>
    )
}

const styles = StyleSheet.create({
    items: {
        gap: SPACING.xxxs,
        paddingHorizontal: SPACING.lg
    },
    row: {
        width: '100%'
    }
})
