import { useCallback, useContext, useMemo } from 'react'

import { useDrawerState } from './use-drawer-state'
import { toggleInSet } from '@/shared/utils/toggle-in-set'
import { PinnedContext } from '@/shared/context/pinned-context'
import { UtilsContext } from '@/shared/context/utils-context'

export const useUtils = () => {
    const { drawerFolderPath, setDrawerFolderPath } = useContext(UtilsContext)
    const { collapsedFolders, setCollapsedFolders } = useDrawerState()
    const { pinned, updatePinned } = useContext(PinnedContext)

    const onPinned = useCallback(
        (id) => updatePinned(toggleInSet(pinned, id)),
        [pinned, updatePinned]
    )

    const toggleFolder = useCallback(
        (id) => setCollapsedFolders(toggleInSet(collapsedFolders, id)),
        [collapsedFolders, setCollapsedFolders]
    )

    const collapseAll = useCallback(
        (ids) => setCollapsedFolders(new Set(ids)),
        [setCollapsedFolders]
    )

    const expandAll = useCallback(
        () => setCollapsedFolders(new Set()),
        [setCollapsedFolders]
    )

    const setFoldersCollapsed = useCallback((ids, collapsed) => {
        const next = new Set(collapsedFolders)

        ids.forEach((id) => (collapsed ? next.add(id) : next.delete(id)))
        setCollapsedFolders(next)
    }, [collapsedFolders, setCollapsedFolders])

    return useMemo(() => ({
        pinned,
        collapsedFolders,
        drawerFolderPath,
        setDrawerFolderPath,
        updatePinned,
        onPinned,
        toggleFolder,
        collapseAll,
        expandAll,
        setFoldersCollapsed
    }), [
        pinned,
        collapsedFolders,
        drawerFolderPath,
        setDrawerFolderPath,
        updatePinned,
        onPinned,
        toggleFolder,
        collapseAll,
        expandAll,
        setFoldersCollapsed
    ])
}
