
import { MenuItem } from './menu-item'

import { Check } from '@/ui/icons/check'
import { useTheme } from '@/ui/hooks/use-theme'

import { TINT } from '@notes/shared/tokens/transparent'

export const SelectMenuItem = ({ selected, ...props }) => {
    const { colors } = useTheme()

    return (
        <MenuItem
            trailingIcon={selected ? Check : undefined}
            highlight={selected ? colors.tertiary + TINT.selected : undefined}
            {...props}
        />
    )
}
