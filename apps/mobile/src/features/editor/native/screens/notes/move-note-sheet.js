import { memo, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CollapsibleTreeSheet } from '@/features/editor/native/screens/notes/collapsible-tree-sheet'

import { useFolders } from '@/shared/hooks/use-folders'

import { markChildren } from '@notes/shared/utils/collapsible-tree'

import { TEST_IDS } from '@notes/shared/constants/test-ids'

export const MoveNoteSheet = memo(({
    sheet,
    folderPath,
    onSelect
}) => {
    const { t } = useTranslation()
    const { folders } = useFolders()

    const items = useMemo(() => markChildren(folders).map((folder) => ({
        key: folder.path,
        title: folder.name,
        depth: folder.depth,
        hasChildren: folder.hasChildren,
        disabled: folder.path === folderPath,
        emphasized: folder.path === folderPath
    })), [folders, folderPath])

    return (
        <CollapsibleTreeSheet
            sheet={sheet}
            items={items}
            onSelect={onSelect}
            title={t('button.move')}
            itemTestID={TEST_IDS.MOVE_TARGET}
        />
    )
})
