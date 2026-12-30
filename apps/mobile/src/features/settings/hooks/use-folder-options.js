import { useMemo } from 'react'

import { useFolders } from '@/shared/hooks/use-folders'
import { ROOT_FOLDER_PATH, getDescendantFolders } from '@/shared/utils/folder-paths'

import { SPACING } from '@notes/shared/constants/theme'

export function useFolderOptions(folderPath, rootLabel) {
    const { folders } = useFolders()

    const descendants = useMemo(() => (
        getDescendantFolders(folders, ROOT_FOLDER_PATH)
    ), [folders])

    const items = useMemo(() => [
        { value: ROOT_FOLDER_PATH, title: rootLabel },
        ...descendants.map((folder) => ({
            value: folder.path,
            title: folder.name,
            indent: folder.depth * SPACING.lg
        }))
    ], [descendants, rootLabel])

    const selected = descendants.find((folder) => folder.path === folderPath)

    return {
        items,
        selectedValue: folderPath,
        description: selected ? selected.name : rootLabel
    }
}
