import { useMemo } from 'react'

import { useFolders } from '@/shared/hooks/use-folders'

import { SPACING } from '@/shared/constants/theme'

export function useFolderOptions(folderId, rootLabel) {
    const { activeFolder, getDescendants } = useFolders()

    const descendants = useMemo(() => (
        activeFolder ? getDescendants(activeFolder.id) : []
    ), [activeFolder, getDescendants])

    const items = useMemo(() => [
        { value: '', title: rootLabel },
        ...descendants.map((folder) => ({
            value: folder.id,
            title: folder.alias,
            indent: folder.depth * SPACING.lg
        }))
    ], [descendants, rootLabel])

    const selected = descendants.find((folder) => folder.id === folderId)

    return {
        items,
        selectedValue: folderId,
        description: selected ? selected.alias : rootLabel
    }
}
