import { ToastAndroid } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Dialog } from '@/ui/dialog'
import { FilledButton } from '@/ui/button/filled-button'
import { TextButton } from '@/ui/button/text-button'
import { FilledTextField } from '@/ui/input/filled-text-field'

import { useEditDialogInput } from '@/shared/hooks/use-dialog-input'
import { useHaptics } from '@/shared/hooks/use-haptics'
import { useSingleFlight } from '@/shared/hooks/use-single-flight'
import { useFolders } from '@/shared/hooks/use-folders'

import { FEEDBACK_TYPES } from '@/shared/constants/feedback-types'
import { REPOSITORY_RESULTS } from '@/shared/constants/repository-results'

export const RenameFolderDialog = ({
    visible,
    onDismiss,
    repositoryId,
    folderPath
}) => {
    const { t } = useTranslation()
    const { vibrate } = useHaptics()
    const { repositories, folders, renameFolder, renameRepository } = useFolders()

    const isFolder = folderPath !== undefined && folderPath !== null
    const targetKey = isFolder ? folderPath : repositoryId

    const getInitialName = (key) => {
        const target = isFolder
            ? folders.find((folder) => folder.path === key)
            : repositories.find((repository) => repository.id === key)

        return target?.name || ''
    }
    const [name, setName, placeholder, disabled] = useEditDialogInput(targetKey, getInitialName)

    const [onUpdate, updating] = useSingleFlight(async () => {
        if (disabled) return

        const result = isFolder
            ? await renameFolder(folderPath, name.trim())
            : await renameRepository(repositoryId, name.trim())
        onDismiss()

        if (result === REPOSITORY_RESULTS.ERROR) {
            ToastAndroid.show(t('repositories.rename.failed'), ToastAndroid.SHORT)
            return
        }

        vibrate(FEEDBACK_TYPES.SUCCESS)
    })

    return (
        <Dialog
            title={t(isFolder ? 'repositories.edit_folder' : 'repositories.rename.title')}
            visible={visible}
            onDismiss={onDismiss}
            locked={updating}
            dismiss={(
                <TextButton disabled={updating} onPress={onDismiss}>
                    {t('button.cancel')}
                </TextButton>
            )}
            confirm={(
                <FilledButton
                    loading={updating}
                    onPress={onUpdate}
                    disabled={disabled}
                >
                    {t('button.update')}
                </FilledButton>
            )}
        >
            <FilledTextField
                autoFocus
                multiline={false}
                disabled={updating}
                value={name}
                placeholder={placeholder}
                onChangeText={setName}
            />
        </Dialog>
    )
}
