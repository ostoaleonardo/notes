import { buildBacklinkLink, escapeHtml } from '@notes/shared/utils/wiki-links'
import { fillTemplate } from '@notes/shared/utils/fill-template'

import { BACKLINKS_TEMPLATE, MENTION_ITEM_TEMPLATE } from '@notes/shared/constants/backlinks-html'
import {
    BACKLINKS_CLASS,
    BACKLINKS_TITLE_CLASS,
    MENTIONS_CLASS,
    MENTION_ROW_CLASS,
    MENTION_ACTION_CLASS
} from '@notes/shared/constants/backlinks'
import { LINK_MENTION_SCHEME } from '@/features/editor/native/constants/unlinked-mentions'

export const buildUnlinkedMentionsHtml = (
    mentions,
    label,
    actionLabel,
    folderPathByNote = new Map()
) => {
    if (!mentions.length) return ''

    const items = mentions.map((note) => fillTemplate(MENTION_ITEM_TEMPLATE, {
        rowClass: MENTION_ROW_CLASS,
        link: buildBacklinkLink(note, folderPathByNote),
        actionHref: `${LINK_MENTION_SCHEME}${encodeURIComponent(note.path)}`,
        actionClass: MENTION_ACTION_CLASS,
        action: escapeHtml(actionLabel)
    })).join('')

    return fillTemplate(BACKLINKS_TEMPLATE, {
        className: `${BACKLINKS_CLASS} ${MENTIONS_CLASS}`,
        titleClass: BACKLINKS_TITLE_CLASS,
        label: escapeHtml(label),
        items
    })
}
