import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { AddTemplate } from '@/features/drawer/screens/dialogs/add-template'
import { AddTemplateFolder } from '@/features/drawer/screens/dialogs/add-template-folder'
import { DrawerView } from './drawer-view'
import { DrawerTemplatesEmpty } from './drawer-empty'
import { DrawerLevelNote } from './drawer-level-note'
import { DrawerTemplateFolderItem } from './drawer-template-folder-item'

import { useCurrentNote } from '@/shared/hooks/use-current-note'
import { useFolders } from '@/shared/hooks/use-folders'
import { useTemplatesList } from '@/shared/hooks/use-templates-list'
import { useUtils } from '@/shared/hooks/use-utils'
import { openEditor } from '@/shared/utils/open-editor'
import {
    flattenTemplateTree,
    isTemplatePath,
    templateFilenameOf,
    toTemplatePath
} from '@/shared/utils/template-path'

import { CreateNewFolder } from '@/icons/create-new-folder'
import { Add } from '@/icons/add'
import { CollapseAll } from '@/icons/collapse-all'
import { ExpandAll } from '@/icons/expand-all'

import { REPOSITORY_ACTIONS } from '@/features/drawer/constants/repository-actions'
import { TEMPLATE_FOLDER_KEY_PREFIX } from '@/shared/constants/template-paths'
import { DRAWER_ITEM_TYPES, DRAWER_TOOLBAR_KEYS } from '@/shared/constants/drawer-views'
import { TEST_IDS } from '@notes/shared/constants/test-ids'

export const DrawerTemplatesView = ({ closeDrawer }) => {
    const { t } = useTranslation()
    const { currentId } = useCurrentNote()
    const { collapsedFolders, setFoldersCollapsed } = useUtils()
    const { activeRepository } = useFolders()
    const { templates, folders, loading, refresh } = useTemplatesList([activeRepository?.id])
    const [addTemplateFolderPath, setAddTemplateFolderPath] = useState(null)
    const [addSubfolderParent, setAddSubfolderParent] = useState(null)

    const rows = useMemo(
        () => flattenTemplateTree(templates, folders, collapsedFolders),
        [templates, folders, collapsedFolders]
    )

    const activeFilename = isTemplatePath(currentId) ? templateFilenameOf(currentId) : ''

    const onOpenTemplate = useCallback((filename) => {
        openEditor(toTemplatePath(filename), currentId)
        closeDrawer()
    }, [closeDrawer, currentId])

    const onDismissAddTemplate = useCallback(() => {
        setAddTemplateFolderPath(null)
        refresh()
        closeDrawer()
    }, [refresh, closeDrawer])

    const onDismissAddSubfolder = useCallback(() => {
        setAddSubfolderParent(null)
        refresh()
    }, [refresh])

    const onFolderAction = useCallback((action, path) => {
        if (action === REPOSITORY_ACTIONS.CREATE_NOTE) setAddTemplateFolderPath(path)
        if (action === REPOSITORY_ACTIONS.ADD_SUBFOLDER) setAddSubfolderParent(path)
    }, [])

    const folderIds = useMemo(
        () => folders.map((path) => TEMPLATE_FOLDER_KEY_PREFIX + path),
        [folders]
    )

    const anyCollapsed = folderIds.some((id) => collapsedFolders.has(id))

    const onToggleCollapseAll = useCallback(() => {
        setFoldersCollapsed(folderIds, !anyCollapsed)
    }, [setFoldersCollapsed, folderIds, anyCollapsed])

    const toolbarItems = useMemo(() => [
        {
            key: 'new-template',
            testID: TEST_IDS.DRAWER_NEW_TEMPLATE,
            icon: Add,
            onPress: () => setAddTemplateFolderPath(''),
            accessibilityLabel: t('templates.new')
        },
        {
            key: 'add-subfolder',
            icon: CreateNewFolder,
            onPress: () => setAddSubfolderParent(''),
            accessibilityLabel: t('repositories.add_subfolder')
        },
        {
            key: DRAWER_TOOLBAR_KEYS.TOGGLE_ALL,
            icon: anyCollapsed ? ExpandAll : CollapseAll,
            onPress: onToggleCollapseAll,
            accessibilityLabel: t(anyCollapsed ? 'drawer.expand_all' : 'drawer.collapse_all')
        }
    ], [t, anyCollapsed, onToggleCollapseAll])

    const hasFolders = useMemo(() => rows.some((row) => row.type === DRAWER_ITEM_TYPES.FOLDER), [rows])

    const renderItem = useCallback(({ item }) => {
        if (item.type === DRAWER_ITEM_TYPES.FOLDER) {
            return (
                <DrawerTemplateFolderItem
                    folder={item}
                    onAction={onFolderAction}
                />
            )
        }

        return (
            <DrawerLevelNote
                depth={item.depth}
                note={{
                    path: item.template.filename,
                    title: t(`templates.names.${item.template.name}`, item.template.name)
                }}
                active={item.template.filename === activeFilename}
                showSlot={hasFolders}
                onOpenNote={onOpenTemplate}
            />
        )
    }, [t, activeFilename, hasFolders, onOpenTemplate, onFolderAction])

    return (
        <DrawerView
            data={rows}
            ListEmptyComponent={DrawerTemplatesEmpty}
            loading={loading}
            renderItem={renderItem}
            toolbarItems={toolbarItems}
        >
            <AddTemplate
                visible={addTemplateFolderPath !== null}
                folder={addTemplateFolderPath || ''}
                onDismiss={onDismissAddTemplate}
            />
            <AddTemplateFolder
                visible={addSubfolderParent !== null}
                parent={addSubfolderParent || ''}
                onDismiss={onDismissAddSubfolder}
            />
        </DrawerView>
    )
}
