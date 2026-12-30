import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { SelectOption } from './select-option'

import { useDefaultNoteFolder } from '@/shared/hooks/use-default-note-folder'
import { useRepositorySettings } from '@/shared/hooks/use-repository-settings'
import { useFolderOptions } from '@/features/settings/hooks/use-folder-options'
import { defaultNoteFolderSettings } from '@/shared/utils/default-note-folder'

import { TEST_IDS } from '@notes/shared/constants/test-ids'

export const DefaultNoteFolderOption = () => {
    const { t } = useTranslation()
    const { updateSettings } = useRepositorySettings()
    const defaultFolderPath = useDefaultNoteFolder()
    const folder = useFolderOptions(defaultFolderPath, t('settings.notes.default_folder.root'))

    const onSelect = useCallback((path) => {
        updateSettings(defaultNoteFolderSettings(path))
    }, [updateSettings])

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
