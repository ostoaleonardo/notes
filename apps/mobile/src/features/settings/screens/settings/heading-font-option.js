import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { FontOption } from './font-option'
import { ListItem } from '@/ui/list-item'

import { useHeadingFont } from '@/shared/hooks/use-heading-font'

import {
    HEADING_FONT_FAMILIES,
    HEADING_FONT_PREVIEW,
    HEADING_FONT_TRANSLATION_KEY
} from '@/shared/constants/heading-fonts'
import { SPACING } from '@notes/shared/constants/theme'
import { TEST_IDS } from '@notes/shared/constants/test-ids'

export const HeadingFontOption = () => {
    const { t } = useTranslation()
    const { fontKey, setFontKey } = useHeadingFont()

    return (
        <ListItem
            title={t(`${HEADING_FONT_TRANSLATION_KEY}.title`)}
            description={t(`${HEADING_FONT_TRANSLATION_KEY}.description`)}
        >
            <View style={styles.options}>
                {Object.entries(HEADING_FONT_FAMILIES).map(([value, family]) => (
                    <FontOption
                        key={value}
                        fontFamily={family}
                        preview={HEADING_FONT_PREVIEW}
                        active={fontKey === value}
                        onPress={() => setFontKey(value)}
                        testID={TEST_IDS.HEADING_FONT_PREFIX + value}
                    >
                        {t(`${HEADING_FONT_TRANSLATION_KEY}.${value}`)}
                    </FontOption>
                ))}
            </View>
        </ListItem>
    )
}

const styles = StyleSheet.create({
    options: {
        width: '100%',
        paddingVertical: SPACING.sm,
        marginTop: SPACING.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-evenly'
    }
})
