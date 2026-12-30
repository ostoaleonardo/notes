import { memo, useCallback } from 'react'
import { View } from 'react-native'

import { DrawerFolderActions } from './drawer-folder-actions'
import { TreeRow } from '@/ui/tree-row'

import { useMenuAction } from '@/shared/hooks/use-menu-action'

export const DrawerLevelFolder = memo(({
    folder,
    onEnter,
    onAction
}) => {
    const menu = useMenuAction()

    const onPress = useCallback(() => onEnter(folder.path), [onEnter, folder.path])

    const handleAction = useCallback((action) => {
        onAction(action, folder.path)
    }, [onAction, folder.path])

    return (
        <View>
            <TreeRow
                collapsed
                label={folder.name}
                onPress={onPress}
                onLongPress={menu.onOpen}
            />
            <DrawerFolderActions menu={menu} onAction={handleAction} />
        </View>
    )
})
