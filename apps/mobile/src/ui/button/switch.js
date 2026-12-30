import { useCallback, useContext, useMemo } from 'react'
import { Pressable, View } from 'react-native'
import { Host, Switch as ComposeSwitch } from '@expo/ui/jetpack-compose'

import { ComposeContext } from '@/ui/compose-context'
import { getSwitchColors } from '@/ui/utils/compose-colors'
import { useTheme } from '@/ui/hooks/use-theme'

export const Switch = ({
    value,
    onValueChange,
    accessibilityLabel
}) => {
    const { colors, dark } = useTheme()
    const switchColors = useMemo(() => getSwitchColors(colors), [colors])
    const inCompose = useContext(ComposeContext)
    const onPress = useCallback(() => onValueChange(!value), [onValueChange, value])

    if (inCompose) {
        return (
            <ComposeSwitch
                value={value}
                colors={switchColors}
                onCheckedChange={onValueChange}
            />
        )
    }

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole='switch'
            accessibilityState={{ checked: value }}
            accessibilityLabel={accessibilityLabel}
        >
            <View importantForAccessibility='no-hide-descendants'>
                <Host matchContents colorScheme={dark ? 'dark' : 'light'} pointerEvents='none'>
                    <ComposeSwitch value={value} colors={switchColors} />
                </Host>
            </View>
        </Pressable>
    )
}
