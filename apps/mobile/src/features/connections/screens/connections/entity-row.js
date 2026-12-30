import { memo, useCallback } from 'react'

import { ListItem } from '@/ui/list-item'

import { getEntityIcon } from './entity-icon'

import { ICON_SIZE } from '@notes/shared/constants/theme'

export const EntityRow = memo(({
    entity,
    title,
    caption,
    background,
    children,
    onPress
}) => {
    const handlePress = useCallback(() => onPress(entity), [onPress, entity])

    return (
        <ListItem
            title={title}
            description={caption}
            background={background}
            onPress={handlePress}
            trailingIcon={getEntityIcon(entity, title)}
            trailingIconSize={ICON_SIZE.lg}
        >
            {children}
        </ListItem>
    )
})
