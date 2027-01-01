import { createNoteActions } from '@/shared/utils/note-actions'
import { createLinkRetargeter } from '@/shared/utils/link-retargeter'
import { linkUpdateChannel } from '@/shared/utils/link-update-channel'
import { createLinkPropagation } from '@/shared/utils/note-link-propagation'

export const buildNoteActions = ({ latestRef, setNotes, fileStorage, saveQueue }) => {
    const latest = () => latestRef.current
    const links = createLinkPropagation({ latest, setNotes, fileStorage })
    const noteActions = createNoteActions({
        latest,
        setNotes,
        fileStorage,
        saveQueue,
        links,
        retargeter: createLinkRetargeter({
            fileStorage,
            ...linkUpdateChannel
        })
    })

    return {
        ...noteActions,
        propagateWikiLinkRename: links.propagateWikiLinkRename,
        propagateHeadingRename: links.propagateHeadingRename
    }
}
