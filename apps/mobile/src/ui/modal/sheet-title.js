import { StyleSheet } from 'react-native'

import { Typography } from '@/ui/typography'

import { SPACING } from '@notes/shared/tokens/theme'

export const SheetTitle = ({ children }) => {
    return (
        <Typography
            heading
            variant='titleLarge'
            styleProps={styles.title}
        >
            {children}
        </Typography>
    )
}

const styles = StyleSheet.create({
    title: {
        paddingHorizontal: SPACING.lg,
        paddingBottom: SPACING.md
    }
})
