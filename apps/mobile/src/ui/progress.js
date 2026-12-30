import { useMemo } from 'react'
import { LoadingIndicator } from '@expo/ui/jetpack-compose'
import { size } from '@expo/ui/jetpack-compose/modifiers'

import { ComposeHost } from '@/ui/compose-context'
import { useTheme } from '@/ui/hooks/use-theme'

import { ICON_SIZE } from '@notes/shared/tokens/theme'

export const Progress = ({ dimension = ICON_SIZE.xxl }) => {
    const { colors } = useTheme()
    const modifiers = useMemo(() => [size(dimension, dimension)], [dimension])

    return (
        <ComposeHost>
            <LoadingIndicator color={colors.onBackground} modifiers={modifiers} />
        </ComposeHost>
    )
}
