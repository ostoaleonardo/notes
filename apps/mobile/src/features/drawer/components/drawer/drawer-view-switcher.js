import { memo } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Menu } from '@/ui/menu/menu'
import { MenuGroup } from '@/ui/menu/menu-group'
import { SelectMenuItem } from '@/ui/menu/select-menu-item'
import { Typography } from '@/ui/typography'
import { useTheme } from '@/ui/hooks/use-theme'

import { useMenuAction } from '@/shared/hooks/use-menu-action'

import { KeyboardArrowDown } from '@/ui/icons/keyboard-arrow-down'
import { KeyboardArrowUp } from '@/ui/icons/keyboard-arrow-up'

import { BUTTON } from '@/shared/constants/components'
import { MENU_ALIGN } from '@/ui/tokens/components'
import { DRAWER_VIEWS, DRAWER_VIEW_LABELS } from '@/shared/constants/drawer-views'
import { TRANSPARENT } from '@notes/shared/constants/themes'
import { RADIUS, SPACING, ICON_SIZE, OPACITY } from '@notes/shared/constants/theme'
import { TEST_IDS } from '@notes/shared/constants/test-ids'
import { getMenuItemTestId } from '@/ui/utils/test-ids'

const VIEW_OPTIONS = Object.values(DRAWER_VIEWS)

export const DrawerViewSwitcher = memo(({ view, onChange }) => {
    const { t } = useTranslation()
    const { colors } = useTheme()
    const { visible, onOpen, onClose, trigger } = useMenuAction()
    const Chevron = visible ? KeyboardArrowDown : KeyboardArrowUp

    return (
        <Menu
            align={MENU_ALIGN.START}
            visible={visible}
            onClose={onClose}
            anchor={(
                <Pressable
                    accessibilityRole='button'
                    onPress={onOpen}
                    testID={TEST_IDS.DRAWER_VIEW_SWITCHER}
                    accessibilityLabel={t('drawer.change_view')}
                    style={({ pressed }) => [
                        styles.pill,
                        {
                            opacity: pressed ? OPACITY.pressed : 1,
                            backgroundColor: colors.onBackground + TRANSPARENT[10]
                        }
                    ]}
                >
                    <Typography
                        bold={true}
                        uppercase={true}
                    >
                        {t(DRAWER_VIEW_LABELS[view])}
                    </Typography>
                    <Chevron
                        width={ICON_SIZE.md}
                        height={ICON_SIZE.md}
                        color={colors.onBackground}
                    />
                </Pressable>
            )}
        >
            <MenuGroup>
                {VIEW_OPTIONS.map((option) => (
                    <SelectMenuItem
                        key={option}
                        testID={getMenuItemTestId(option)}
                        title={t(DRAWER_VIEW_LABELS[option])}
                        selected={option === view}
                        onPress={() => trigger(() => onChange(option))}
                    />
                ))}
            </MenuGroup>
        </Menu>
    )
})

const styles = StyleSheet.create({
    pill: {
        gap: SPACING.sm,
        height: BUTTON.size,
        paddingStart: SPACING.lg,
        paddingEnd: SPACING.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderRadius: RADIUS.xl
    }
})
