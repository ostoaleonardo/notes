import { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { RepositoryItem } from '@/features/repositories/screens/repositories/repository-item'
import { DeleteFolderDialog } from '@/shared/components/delete-folder-dialog'
import { ForgetRepositoryDialog } from '@/features/repositories/screens/repositories/forget-repository-dialog'
import { RenameFolderDialog } from '@/shared/components/rename-folder-dialog'
import { AnimatedList } from '@/ui/animated/animated-list'
import { FloatingActionButton } from '@/ui/button/floating-action-button'
import { GroupedList } from '@/ui/grouped-list'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useOnForeground } from '@/shared/hooks/use-on-foreground'
import { usePro } from '@/shared/hooks/use-pro'
import { useFolders } from '@/shared/hooks/use-folders'
import { useNavigationState } from '@/shared/context/navigation-readiness-context'
import { useSingleFlight } from '@/shared/hooks/use-single-flight'
import { getFolderNoteCounts } from '@/shared/utils/folder-note-counts'

import { Folder } from '@/icons/folder'
import { logError } from '@notes/shared/utils/log-error'

import { ROUTES } from '@/shared/constants/routes'
import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'
import { FREE_REPOSITORIES_LIMIT } from '@/shared/constants/default-values'
import { SPACING } from '@notes/shared/constants/theme'
import { REPOSITORY_RESULTS } from '@/shared/constants/repository-results'
import { TEST_IDS } from '@notes/shared/constants/test-ids'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const RepositoriesScreen = () => {
    const { t } = useTranslation()
    const { bottom } = useSafeAreaInsets()
    const { phase } = useNavigationState()
    const { scanMarkdownFiles } = useFileStorage()
    const { pro } = usePro()

    const {
        repositories,
        activeRepositoryId,
        addRepository,
        setActiveRepository,
        getRepositoryFolders
    } = useFolders()

    const [counts, setCounts] = useState({})
    const [renameId, setRenameId] = useState('')
    const [forgetId, setForgetId] = useState('')
    const [deleteId, setDeleteId] = useState('')

    const refreshCounts = useCallback(() => (
        getFolderNoteCounts(repositories, getRepositoryFolders, scanMarkdownFiles)
            .then(setCounts)
            .catch((error) => logError(LOG_MESSAGES.ERROR_COUNTING_FOLDER_NOTES, error))
    ), [repositories, getRepositoryFolders, scanMarkdownFiles])

    useEffect(() => {
        refreshCounts()
    }, [refreshCounts])
    useOnForeground(refreshCounts)

    const canAddRepository = pro || repositories.length < FREE_REPOSITORIES_LIMIT

    const [onAddRepository] = useSingleFlight(async () => {
        if (!canAddRepository) {
            showSnackbar(t('repositories.pro_required'))
            return
        }

        const result = await addRepository()
        if (result === REPOSITORY_RESULTS.DUPLICATE) {
            showSnackbar(t('repositories.already_added'))
        } else if (result === REPOSITORY_RESULTS.UNSUPPORTED) {
            showSnackbar(t('repositories.unsupported_location'))
        } else if (result === REPOSITORY_RESULTS.ERROR) {
            showSnackbar(t('repositories.add_failed'))
        }
    })

    const onOpen = useCallback((id) => {
        setActiveRepository(id)
        if (phase === NAVIGATION_PHASES.READY) router.replace(ROUTES.HOME)
    }, [setActiveRepository, phase])

    const keyExtractor = useCallback((repository) => repository.id, [])
    const onDismissRename = useCallback(() => setRenameId(''), [])
    const onDismissForget = useCallback(() => setForgetId(''), [])
    const onDismissDelete = useCallback(() => setDeleteId(''), [])

    const renderItem = useCallback(({ item }) => (
        <RepositoryItem
            repository={item}
            count={t('count.notes', { count: counts[item.id] || 0 })}
            active={item.id === activeRepositoryId}
            onOpen={onOpen}
            onRename={setRenameId}
            onForget={setForgetId}
            onDelete={setDeleteId}
        />
    ), [t, counts, activeRepositoryId, onOpen])

    return (
        <View style={{ flex: 1 }}>
            <GroupedList
                component={AnimatedList}
                contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: bottom }}
                gap={SPACING.xxxs}
                data={repositories}
                keyExtractor={keyExtractor}
                emptyLabel={t('message.notes.empty')}
                renderItem={renderItem}
            />

            <FloatingActionButton
                icon={Folder}
                label={t('repositories.choose.button')}
                onPress={onAddRepository}
                testID={TEST_IDS.REPOSITORIES_ADD}
            />

            <RenameFolderDialog
                visible={!!renameId}
                repositoryId={renameId}
                onDismiss={onDismissRename}
            />
            <ForgetRepositoryDialog
                visible={!!forgetId}
                repositoryId={forgetId}
                onDismiss={onDismissForget}
            />
            <DeleteFolderDialog
                visible={!!deleteId}
                repositoryId={deleteId}
                onDismiss={onDismissDelete}
            />
        </View>
    )
}
