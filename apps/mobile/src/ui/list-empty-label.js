import { StyleSheet, View } from 'react-native'

import { Typography } from '@/ui/typography'

import { OPACITY } from '@notes/shared/tokens/theme'

export const ListEmptyLabel = ({ label }) => (
    <View style={styles.empty}>
        <Typography
            opacity={OPACITY.muted}
            variant='bodySmall'
            textAlign='center'
        >
            {label}
        </Typography>
    </View>
)

const styles = StyleSheet.create({
    empty: {
        flex: 1,
        justifyContent: 'center'
    }
})
