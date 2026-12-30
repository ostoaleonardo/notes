import { memo } from 'react'

import { LinkMarkdown } from '@/features/editor/native/screens/modals/link-markdown'
import { TableMarkdown } from '@/features/editor/native/screens/modals/table-markdown'
import { ImageMarkdown } from '@/features/editor/native/screens/modals/image-markdown'
import { ModalBottomSheet } from '@/ui/modal/modal-bottom-sheet'

import { MARKDOWN_ACTIONS } from '@notes/shared/constants/markdown-actions'

export const MarkdownInsertSheets = memo(({
    linkSheet,
    tableSheet,
    imageSheet,
    folderPath,
    action
}) => {
    const { ref: linkSheetRef } = linkSheet
    const { ref: tableSheetRef } = tableSheet
    const { ref: imageSheetRef } = imageSheet

    return (
        <>
            <ModalBottomSheet
                enableDynamicSizing
                ref={linkSheetRef}
            >
                <LinkMarkdown
                    onClose={linkSheet.onClose}
                    onInsert={(payload) => action.run(MARKDOWN_ACTIONS.LINK, payload)}
                />
            </ModalBottomSheet>

            <ModalBottomSheet
                enableDynamicSizing
                ref={tableSheetRef}
                enablePanDownToClose={false}
                dismissOnClickOutside
                dismissOnBackPress
            >
                <TableMarkdown
                    onClose={tableSheet.onClose}
                    onInsert={(payload) => action.run(MARKDOWN_ACTIONS.TABLE, payload)}
                />
            </ModalBottomSheet>

            <ModalBottomSheet
                enableDynamicSizing
                ref={imageSheetRef}
            >
                <ImageMarkdown
                    onClose={imageSheet.onClose}
                    folderPath={folderPath}
                    onInsert={(payload) => action.run(
                        payload.embed ? MARKDOWN_ACTIONS.IMAGE_EMBED : MARKDOWN_ACTIONS.IMAGE,
                        payload
                    )}
                />
            </ModalBottomSheet>
        </>
    )
})
