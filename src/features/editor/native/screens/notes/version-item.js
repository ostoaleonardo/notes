import { memo, useCallback } from 'react'

import { AnimatedView } from '@/ui/animated/animated-view'
import { ListItem } from '@/ui/list-item'

import { useLanguage } from '@/shared/hooks/use-language'
import { getFormattedDate } from '@/shared/utils/formatted-date'

export const VersionItem = memo(({ version, onSelect }) => {
    const { currentLanguage } = useLanguage()

    const onPress = useCallback(() => onSelect(version), [onSelect, version])

    return (
        <AnimatedView>
            <ListItem
                emphasized
                uppercase={false}
                title={version.title}
                description={getFormattedDate(version.createdAt, currentLanguage)}
                onPress={onPress}
            />
        </AnimatedView>
    )
})
