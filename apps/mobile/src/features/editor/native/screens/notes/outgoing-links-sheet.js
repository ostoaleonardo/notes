import { memo, useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ListItem } from '@/ui/list-item'
import { ListSheet } from '@/ui/modal/list-sheet'
import { useTheme } from '@/ui/hooks/use-theme'

import { useBottomSheet } from '@/shared/hooks/use-bottom-sheet'
import { useFolders } from '@/shared/hooks/use-folders'
import { useNotes } from '@/shared/hooks/use-notes'
import { getEditorPath } from '@/shared/utils/editor-path'
import { linkIndex } from '@/shared/utils/link-index'
import { logError } from '@notes/shared/utils/log-error'
import { pushOnce } from '@/shared/utils/navigation'

import { ArrowForward } from '@/icons/arrow-forward'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

const OutgoingLinkItem = memo(({ item, onPress }) => {
    const { colors } = useTheme()
    const resolved = !!item.path
    const handlePress = useCallback(() => onPress(item.path), [onPress, item.path])

    return (
        <ListItem
            uppercase={false}
            title={item.title}
            background={colors.surfaceVariant}
            onPress={resolved ? handlePress : undefined}
            trailingIcon={resolved ? ArrowForward : undefined}
        />
    )
})

export const OutgoingLinksSheet = memo(({
    content,
    selfPath,
    onClose
}) => {
    const { t } = useTranslation()
    const { notes } = useNotes()
    const { activeRepository } = useFolders()
    const sheet = useBottomSheet()

    const [links, setLinks] = useState([])

    useEffect(() => {
        linkIndex
            .findOutgoingLinks({ content, selfPath, notes, repositoryId: activeRepository.id })
            .then(setLinks)
            .catch((error) => logError(LOG_MESSAGES.ERROR_LOADING_OUTGOING_LINKS, error))
    }, [content, selfPath, notes, activeRepository.id])

    const onPress = useCallback((path) => {
        sheet.onClose()
        pushOnce(getEditorPath(path))
    }, [sheet])

    const renderItem = useCallback(({ item }) => (
        <OutgoingLinkItem
            item={item}
            onPress={onPress}
        />
    ), [onPress])

    return (
        <ListSheet
            sheet={sheet}
            presentOnMount
            onClose={onClose}
            title={t('title.outgoing_links')}
            data={links}
            renderItem={renderItem}
            keyExtractor={getLinkKey}
            emptyMessage={t('message.outgoing_links.empty')}
        />
    )
})

const getLinkKey = (item) => item.key
