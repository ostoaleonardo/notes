import { FilterChip, Text } from '@expo/ui/jetpack-compose'

import { ComposeHost } from '@/ui/compose-context'
import { ComposeIcon } from '@/ui/compose-icon'
import { useChipStyle } from '@/ui/hooks/use-chip-style'

import { ICON_SIZE } from '@notes/shared/tokens/theme'

export const Chip = ({
    children,
    leadingIcon,
    colors: overrides,
    selected = false,
    enabled = true,
    style,
    onPress
}) => {
    const { chipColors, border, textStyle } = useChipStyle({ selected, overrides })
    const iconColor = selected ? chipColors.selectedLabelColor : chipColors.labelColor

    return (
        <ComposeHost style={style}>
            <FilterChip
                selected={selected}
                enabled={enabled}
                colors={chipColors}
                border={border}
                onClick={onPress}
            >
                {!!leadingIcon && (
                    <FilterChip.LeadingIcon>
                        <ComposeIcon
                            icon={leadingIcon}
                            size={ICON_SIZE.md}
                            color={iconColor}
                        />
                    </FilterChip.LeadingIcon>
                )}
                <FilterChip.Label>
                    <Text style={textStyle}>
                        {children}
                    </Text>
                </FilterChip.Label>
            </FilterChip>
        </ComposeHost>
    )
}
