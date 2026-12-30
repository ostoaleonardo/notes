import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { Box, Column, ListItem as ComposeListItem, Text } from '@expo/ui/jetpack-compose'
import {
    Shapes,
    clickable,
    clip,
    offset,
    padding,
    testID as testIdModifier
} from '@expo/ui/jetpack-compose/modifiers'

import { ComposeContext, ComposeHost } from '@/ui/compose-context'
import { ComposeIcon } from '@/ui/compose-icon'
import { Touchable } from '@/ui/touchable'
import { useTheme } from '@/ui/hooks/use-theme'
import { useGroupPosition } from '@/ui/hooks/use-group-position'
import { getCornerRadii } from '@/ui/utils/group-position'

import { COMPOSE_LIST_ITEM } from '@/ui/tokens/components'
import { GROUP_AXES } from '@/ui/tokens/group-position'
import { FONTS, ICON_SIZE, SPACING, TYPOGRAPHY_SIZE_VARIANTS } from '@notes/shared/tokens/theme'
import { TINT, TRANSPARENT } from '@notes/shared/tokens/transparent'
import { UI_TEST_IDS } from '@/ui/tokens/test-ids'

export const ListItem = ({
    title,
    description,
    leadingIcon,
    trailingIcon,
    trailingIconSize = ICON_SIZE.xxl,
    trailingAction,
    trailingContent,
    children,
    onPress,
    background,
    testID,
    emphasized = false,
    uppercase = true
}) => {
    const { colors } = useTheme()
    const position = useGroupPosition()
    const radii = getCornerRadii(position, GROUP_AXES.STACKED)

    const container = background ?? colors.surface
    const stacked = !!children

    const modifiers = useMemo(() => [
        ...(stacked ? [] : [clip(Shapes.RoundedCorner({
            topStart: radii.topLeft,
            topEnd: radii.topRight,
            bottomStart: radii.bottomLeft,
            bottomEnd: radii.bottomRight
        }))]),
        ...(onPress && !stacked ? [clickable(onPress)] : [])
    ], [
        stacked,
        radii.topLeft,
        radii.topRight,
        radii.bottomLeft,
        radii.bottomRight,
        onPress
    ])

    const actionSize = trailingAction?.size ?? ICON_SIZE.lg
    const actionOnPress = trailingAction?.onPress
    const actionModifiers = useMemo(() => {
        if (!actionOnPress) return undefined

        const inset = (COMPOSE_LIST_ITEM.actionArea - actionSize) / 2

        return [
            offset(inset, 0),
            clip(Shapes.Circle),
            clickable(actionOnPress),
            padding(inset, inset, inset, inset)
        ]
    }, [actionOnPress, actionSize])

    const listColors = useMemo(() => ({
        containerColor: stacked ? TRANSPARENT.color : container,
        contentColor: colors.onBackground,
        supportingContentColor: colors.onBackground + TINT.placeholder
    }), [stacked, container, colors])

    const textModifiers = useMemo(() => (
        description
            ? [padding(0, COMPOSE_LIST_ITEM.textPadding, 0, COMPOSE_LIST_ITEM.textPadding)]
            : []
    ), [description])

    const titleModifiers = useMemo(() => (testID ? [testIdModifier(testID)] : undefined), [testID])
    const descriptionModifiers = useMemo(
        () => (testID ? [testIdModifier(testID + UI_TEST_IDS.VALUE_SUFFIX)] : undefined),
        [testID]
    )

    const titleStyle = useMemo(() => ({
        fontFamily: emphasized ? FONTS.azeretMedium : FONTS.azeretLight,
        fontSize: TYPOGRAPHY_SIZE_VARIANTS.bodyMedium
    }), [emphasized])

    const descriptionStyle = useMemo(() => ({
        fontFamily: FONTS.azeretLight,
        fontSize: TYPOGRAPHY_SIZE_VARIANTS.bodySmall
    }), [])

    const stackedStyle = useMemo(() => ({
        backgroundColor: container,
        borderTopLeftRadius: radii.topLeft,
        borderTopRightRadius: radii.topRight,
        borderBottomLeftRadius: radii.bottomLeft,
        borderBottomRightRadius: radii.bottomRight
    }), [
        container,
        radii.topLeft,
        radii.topRight,
        radii.bottomLeft,
        radii.bottomRight
    ])

    const row = (
        <ComposeHost
            matchContents={COMPOSE_LIST_ITEM.matchContents}
            style={COMPOSE_LIST_ITEM.hostStyle}
        >
            <ComposeListItem
                colors={listColors}
                modifiers={modifiers}
            >
                <ComposeListItem.HeadlineContent>
                    <Column modifiers={textModifiers}>
                        <Text
                            modifiers={titleModifiers}
                            style={titleStyle}
                        >
                            {uppercase ? title.toLocaleUpperCase() : title}
                        </Text>
                        {!!description && (
                            <Text
                                modifiers={descriptionModifiers}
                                color={listColors.supportingContentColor}
                                style={descriptionStyle}
                            >
                                {description}
                            </Text>
                        )}
                    </Column>
                </ComposeListItem.HeadlineContent>
                {!!leadingIcon && (
                    <ComposeListItem.LeadingContent>
                        <ComposeIcon
                            icon={leadingIcon}
                            size={ICON_SIZE.lg}
                            color={colors.onBackground}
                        />
                    </ComposeListItem.LeadingContent>
                )}
                {!!trailingIcon && (
                    <ComposeListItem.TrailingContent>
                        <ComposeIcon
                            icon={trailingIcon}
                            size={trailingIconSize}
                            color={colors.onBackground}
                        />
                    </ComposeListItem.TrailingContent>
                )}
                {!!trailingAction && (
                    <ComposeListItem.TrailingContent>
                        <Box modifiers={actionModifiers}>
                            <ComposeIcon
                                icon={trailingAction.icon}
                                size={actionSize}
                                color={colors.onBackground}
                                contentDescription={trailingAction.label}
                            />
                        </Box>
                    </ComposeListItem.TrailingContent>
                )}
                {!!trailingContent && (
                    <ComposeListItem.TrailingContent>
                        <ComposeContext.Provider value>
                            {trailingContent}
                        </ComposeContext.Provider>
                    </ComposeListItem.TrailingContent>
                )}
            </ComposeListItem>
        </ComposeHost>
    )

    if (!stacked) return row

    const Card = onPress ? Touchable : View
    const rowPassesTouches = onPress && !trailingAction && !trailingContent

    return (
        <View style={[styles.stacked, stackedStyle]}>
            <Card onPress={onPress}>
                <View pointerEvents={rowPassesTouches ? 'none' : 'auto'}>
                    {row}
                </View>
                <View style={styles.content}>
                    {children}
                </View>
            </Card>
        </View>
    )
}

const styles = StyleSheet.create({
    stacked: {
        overflow: 'hidden'
    },
    content: {
        padding: SPACING.lg,
        paddingTop: 0
    }
})
