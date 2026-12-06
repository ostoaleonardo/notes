import { useCallback, useMemo } from 'react'

import { DrawerView } from './drawer-view'
import { DrawerNotesEmpty } from './drawer-empty'
import { DrawerSortMenu } from './drawer-sort-menu'
import { DrawerCurrentAwareNote } from './drawer-level-note'
import { DrawerLevelFolder } from './drawer-level-folder'
import { DrawerLevelHeader } from './drawer-level-header'
import { DrawerFolderDialogs } from './drawer-folder-dialogs'

import { useCurrentNote } from '@/shared/hooks/use-current-note'
import { useNotesLoading } from '@/shared/hooks/use-notes-loading'
import { useDrawerState } from '@/shared/hooks/use-drawer-state'
import { useDrawerLevel } from '@/features/drawer/hooks/use-drawer-level'
import { useFolderDialogs } from '@/features/drawer/hooks/use-folder-dialogs'
import { useDrawerToolbar } from '@/features/drawer/hooks/use-drawer-toolbar'
import { openEditor } from '@/shared/utils/open-editor'
import { pushOnce } from '@/shared/utils/navigation'

import { REPOSITORY_ACTIONS } from '@/features/drawer/constants/repository-actions'
import { ROUTES } from '@/shared/constants/routes'
import { DRAWER_ITEM_TYPES } from '@/shared/constants/drawer-views'

export const DrawerNotesView = ({ closeDrawer, drawerOpen }) => {
    const loading = useNotesLoading()
    const { currentId } = useCurrentNote()
    const { sort, setSort: onChangeSort } = useDrawerState()
    const dialogs = useFolderDialogs()

    const {
        rows,
        hasFolders,
        folderPath,
        isRoot,
        listRef,
        entering,
        onEnterFolder,
        onUpLevel
    } = useDrawerLevel({ sort, drawerOpen })

    const onOpenNote = useCallback((id) => {
        closeDrawer()
        if (id === currentId) return

        openEditor(id, currentId)
    }, [closeDrawer, currentId])

    const onCreateNote = useCallback((targetPath) => {
        pushOnce({
            pathname: ROUTES.ADD_NOTE,
            params: { folderPath: targetPath }
        })
        closeDrawer()
    }, [closeDrawer])

    const { onAddSubfolder, onEdit, onDelete } = dialogs
    const onRepositoryAction = useCallback((action, targetPath) => {
        if (action === REPOSITORY_ACTIONS.CREATE_NOTE) return onCreateNote(targetPath)
        if (action === REPOSITORY_ACTIONS.ADD_SUBFOLDER) return onAddSubfolder(targetPath)
        if (action === REPOSITORY_ACTIONS.EDIT_FOLDER) return onEdit(targetPath)
        if (action === REPOSITORY_ACTIONS.DELETE) return onDelete(targetPath)
    }, [onCreateNote, onAddSubfolder, onEdit, onDelete])

    const toolbarItems = useDrawerToolbar({ folderPath, isRoot, dialogs, onCreateNote, closeDrawer })

    const toolbarExtra = useMemo(() => (
        <DrawerSortMenu
            sort={sort}
            onChange={onChangeSort}
        />
    ), [sort, onChangeSort])

    const renderItem = useCallback(({ item }) => {
        if (item.type === DRAWER_ITEM_TYPES.NOTE) {
            return (
                <DrawerCurrentAwareNote
                    note={item.note}
                    showSlot={hasFolders}
                    onOpenNote={onOpenNote}
                />
            )
        }

        if (item.type === DRAWER_ITEM_TYPES.LEVEL) {
            return (
                <DrawerLevelHeader
                    folder={item.folder}
                    onBack={onUpLevel}
                />
            )
        }

        return (
            <DrawerLevelFolder
                folder={item.folder}
                onEnter={onEnterFolder}
                onAction={onRepositoryAction}
            />
        )
    }, [
        hasFolders,
        onOpenNote,
        onUpLevel,
        onEnterFolder,
        onRepositoryAction
    ])

    return (
        <>
            <DrawerView
                data={rows}
                ListEmptyComponent={DrawerNotesEmpty}
                loading={loading}
                renderItem={renderItem}
                toolbarItems={toolbarItems}
                toolbarExtra={toolbarExtra}
                listKey={folderPath}
                listRef={listRef}
                listEntering={entering}
            />

            <DrawerFolderDialogs dialogs={dialogs} />
        </>
    )
}
