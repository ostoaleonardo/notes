import { useCallback, useMemo, useState } from 'react'
import { FlatList, Modal, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { FilledButton } from '@/ui/button/filled-button'
import { IconButton } from '@/ui/button/icon-button'
import { TextButton } from '@/ui/button/text-button'
import { Touchable } from '@/ui/touchable'
import { Typography } from '@/ui/typography'
import { useTheme } from '@/ui/hooks/use-theme'
import { NameDialog } from '@/shared/components/name-dialog'

import { useFolderPicker } from '@/shared/hooks/use-folder-picker'
import { pathName } from '@/shared/utils/folder-picker-path'

import { ArrowBack } from '@/icons/arrow-back'
import { Folder } from '@/icons/folder'

import { ICON_SIZE, OPACITY, SPACING } from '@/ui/tokens/theme'

const INTERNAL_STORAGE_INDEX = 0

export const FolderPickerHost = () => {
    const { t } = useTranslation()
    const { colors } = useTheme()
    const insets = useSafeAreaInsets()
    const picker = useFolderPicker()
    const [creating, setCreating] = useState(false)

    const { current, roots, folders, onOpen, onOpenFolder } = picker

    const rootLabel = useCallback((root, index) => (
        index === INTERNAL_STORAGE_INDEX ? t('folder_picker.internal_storage') : root.name
    ), [t])

    const items = useMemo(() => (
        current === null
            ? roots.map((root, index) => ({
                key: root.path,
                label: rootLabel(root, index),
                path: root.path
            }))
            : folders.map((name) => ({ key: name, label: name, path: null }))
    ), [current, roots, folders, rootLabel])

    const title = useMemo(() => {
        if (current === null) return t('repositories.choose.button')

        const index = roots.findIndex((root) => root.path === current)

        return index >= 0 ? rootLabel(roots[index], index) : pathName(current)
    }, [current, roots, rootLabel, t])

    const onPressItem = useCallback((item) => {
        if (item.path) onOpen(item.path)
        else onOpenFolder(item.label)
    }, [onOpen, onOpenFolder])

    const renderItem = useCallback(({ item }) => (
        <Touchable onPress={() => onPressItem(item)}>
            <View style={styles.row}>
                <Folder
                    width={ICON_SIZE.xxl}
                    height={ICON_SIZE.xxl}
                    color={colors.onBackground}
                />
                <Typography>{item.label}</Typography>
            </View>
        </Touchable>
    ), [onPressItem, colors.onBackground])

    const openCreating = useCallback(() => setCreating(true), [])
    const closeCreating = useCallback(() => setCreating(false), [])

    return (
        <Modal
            visible={picker.visible}
            animationType='slide'
            statusBarTranslucent
            onRequestClose={picker.onUp}
        >
            <View
                style={[
                    styles.screen, {
                        backgroundColor: colors.background,
                        paddingTop: insets.top,
                        paddingBottom: insets.bottom
                    }
                ]}
            >
                <View style={styles.header}>
                    <IconButton
                        icon={ArrowBack}
                        label={t('button.back')}
                        onPress={picker.onUp}
                    />
                    <Typography
                        heading
                        numberOfLines={1}
                    >
                        {title}
                    </Typography>
                </View>

                <FlatList
                    data={items}
                    renderItem={renderItem}
                    ListEmptyComponent={(
                        <Typography
                            opacity={OPACITY.muted}
                            textAlign='center'
                            styleProps={styles.empty}
                        >
                            {t('folder_picker.empty')}
                        </Typography>
                    )}
                />

                <View style={styles.footer}>
                    <TextButton
                        disabled={current === null}
                        onPress={openCreating}
                    >
                        {t('folder_picker.new_folder')}
                    </TextButton>
                    <FilledButton
                        disabled={current === null}
                        onPress={picker.onSelect}
                    >
                        {t('folder_picker.select')}
                    </FilledButton>
                </View>
            </View>

            <NameDialog
                visible={creating}
                title={t('folder_picker.new_folder')}
                onDismiss={closeCreating}
                onSubmit={picker.onCreate}
            />
        </Modal>
    )
}

const styles = StyleSheet.create({
    screen: {
        flex: 1
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.md
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.lg,
        paddingHorizontal: SPACING.xl,
        paddingVertical: SPACING.lg
    },
    empty: {
        padding: SPACING.xl
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: SPACING.lg,
        paddingVertical: SPACING.md
    }
})
