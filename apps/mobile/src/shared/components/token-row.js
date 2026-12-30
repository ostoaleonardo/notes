import { memo, useMemo } from 'react'

import { ListItem } from '@/ui/list-item'
import { Check } from '@/ui/icons/check'

import { useTheme } from '@/ui/hooks/use-theme'

import { ContentCopy } from '@/icons/content-copy'

export const TokenRow = memo(({ token, example, label, copied, onCopy, onPress }) => {
    const { colors } = useTheme()

    const action = useMemo(() => ({
        icon: copied ? Check : ContentCopy,
        label,
        onPress: () => onCopy(token)
    }), [copied, label, onCopy, token])

    return (
        <ListItem
            uppercase={false}
            background={colors.surfaceVariant}
            title={token}
            description={example}
            trailingAction={action}
            onPress={onPress}
        />
    )
})
