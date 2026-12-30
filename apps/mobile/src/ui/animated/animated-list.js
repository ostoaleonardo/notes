import { StyleSheet } from 'react-native'
import Animated, { LinearTransition } from 'react-native-reanimated'

import { ListEmptyLabel } from '@/ui/list-empty-label'

import { SPACING } from '@notes/shared/tokens/theme'

export const AnimatedList = ({
    emptyLabel,
    gap = SPACING.lg,
    contentContainerStyle,
    ...props
}) => {
    return (
        <Animated.FlatList
            style={styles.base}
            contentContainerStyle={StyleSheet.flatten([styles.list, { gap }, contentContainerStyle])}
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            itemLayoutAnimation={LinearTransition}
            ListEmptyComponent={<ListEmptyLabel label={emptyLabel} />}
            {...props}
        />
    )
}

const styles = StyleSheet.create({
    base: {
        width: '100%'
    },
    list: {
        flexGrow: 1
    }
})
