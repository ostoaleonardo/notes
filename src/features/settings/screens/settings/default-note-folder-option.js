import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { SelectOption } from './select-option'

import { useFolders } from '@/shared/hooks/use-folders'
import { useDefaultNoteFolder } from '@/shared/hooks/use-default-note-folder'
import { useRepositorySettings } from '@/shared/hooks/use-repository-settings'
import { useFolderOptions } from '@/features/settings/hooks/use-folder-options'
import { buildFolderPathById } from '@/shared/utils/note-path'
import { defaultNoteFolderSettings } from '@/shared/utils/default-note-folder'

import { TEST_IDS } from '@/shared/constants/test-ids'

export const DefaultNoteFolderOption = () => {
    const { t } = useTranslation()
    const { activeFolder, activeFolderTree } = useFolders()
    const { updateSettings } = useRepositorySettings()
    const defaultFolderId = useDefaultNoteFolder()

    const pathById = useMemo(() => buildFolderPathById(activeFolderTree), [activeFolderTree])
    const folderId = defaultFolderId === activeFolder?.id ? '' : defaultFolderId
    const folder = useFolderOptions(folderId, t('settings.notes.default_folder.root'))

    const onSelect = useCallback((id) => {
        updateSettings(defaultNoteFolderSettings(id, activeFolder?.id, pathById))
    }, [updateSettings, activeFolder, pathById])

    return (
        <SelectOption
            title={t('settings.notes.default_folder.title')}
            description={folder.description}
            items={folder.items}
            selectedValue={folder.selectedValue}
            onSelect={onSelect}
            testID={TEST_IDS.SETTING_DEFAULT_NOTE_FOLDER}
        />
    )
}
