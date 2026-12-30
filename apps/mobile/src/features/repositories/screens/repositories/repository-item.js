import { memo, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { RepositoryMenu } from './repository-menu'
import { AnimatedView } from '@/ui/animated/animated-view'
import { Typography } from '@/ui/typography'
import { useTheme } from '@/ui/hooks/use-theme'

import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { useGroupPosition } from '@/ui/hooks/use-group-position'
import { useFolders } from '@/shared/hooks/use-folders'
import { getStackedRadiusStyle } from '@/ui/utils/group-position'
import { IconButton } from '@/ui/button/icon-button'
import { getFolderPath } from '@/features/repositories/utils/repository-path'

import { OpenInNew } from '@/icons/open-in-new'
import { SPACING, OPACITY, RADIUS } from '@notes/shared/constants/theme'

export const RepositoryItem = memo(({
    repository,
    count,
    active,
    onOpen,
    onRename,
    onForget,
    onDelete
}) => {
    const { t } = useTranslation()
    const { colors } = useTheme()
    const { getRepositoryFolders } = useFolders()
    const { isStorageRoot } = useFileStorage()
    const position = useGroupPosition()

    const repositoryId = repository.id
    const onPressOpen = useCallback(() => onOpen(repositoryId), [onOpen, repositoryId])
    const onPressRename = useCallback(() => onRename(repositoryId), [onRename, repositoryId])
    const onPressForget = useCallback(() => onForget(repositoryId), [onForget, repositoryId])
    const onPressDelete = useCallback(() => onDelete(repositoryId), [onDelete, repositoryId])
    const canRename = useMemo(
        () => !isStorageRoot(repository.rootPath),
        [isStorageRoot, repository.rootPath]
    )
    const folderCount = useMemo(
        () => getRepositoryFolders(repositoryId).length,
        [getRepositoryFolders, repositoryId]
    )

    return (
        <AnimatedView
            style={{
                ...styles.container,
                backgroundColor: colors.surface,
                ...getStackedRadiusStyle(position, RADIUS.md)
            }}
        >
            <View style={styles.row}>
                <View style={styles.content}>
                    <Typography
                        bold={active}
                        uppercase
                    >
                        {repository.name}
                    </Typography>
                    <Typography
                        variant='bodySmall'
                        opacity={OPACITY.disabled}
                    >
                        {getFolderPath(repository.rootPath)}
                    </Typography>

                    <Typography
                        variant='bodySmall'
                        opacity={active ? OPACITY.emphasized : OPACITY.muted}
                    >
                        {count}, {t('count.folders', { count: folderCount })}
                    </Typography>
                </View>

                <IconButton
                    icon={OpenInNew}
                    label={t('repositories.open')}
                    onPress={onPressOpen}
                />

                <RepositoryMenu
                    onRename={canRename ? onPressRename : undefined}
                    onForget={onPressForget}
                    onDelete={onPressDelete}
                />
            </View>
        </AnimatedView>
    )
})

const styles = StyleSheet.create({
    container: {
        paddingVertical: SPACING.lg
    },
    row: {
        paddingLeft: SPACING.xl,
        paddingRight: SPACING.sm,
        alignItems: 'center',
        flexDirection: 'row'
    },
    content: {
        flex: 1,
        gap: SPACING.xxs
    }
})
