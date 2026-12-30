import { memo } from 'react'
import { StyleSheet, View } from 'react-native'

import { TreeRow } from '@/ui/tree-row'

import { ArrowBack } from '@/icons/arrow-back'

import { SPACING } from '@notes/shared/constants/theme'

export const DrawerLevelHeader = memo(({
    folder,
    onBack
}) => (
    <View style={styles.container}>
        <TreeRow
            bold
            variant='titleSmall'
            icon={ArrowBack}
            expandable={false}
            label={folder.name}
            onPress={onBack}
        />
    </View>
))

const styles = StyleSheet.create({
    container: {
        marginBottom: SPACING.sm
    }
})
