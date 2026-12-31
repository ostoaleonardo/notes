import { Decoration, EditorView } from '@codemirror/view'

import { isRangeSelected, overlapsAny } from './utils'
import { fullSyntaxTree } from '@notes/editor/dom/full-syntax-tree'
import { ImageWidget, MediaWidget, MissingFileWidget, NoteEmbedWidget, PdfWidget } from './widgets'

import { isSameNoteTarget } from '@notes/shared/utils/wiki-links'
import { parseEmbedMedia } from '@notes/editor/shared/utils/embed-media'
import { parseImageAlias } from '@notes/editor/shared/utils/image-size'
import { buildFileLinkUrl, isFileLinkTarget } from '@notes/shared/utils/file-links'
import { buildIconMaskUrl } from '@notes/editor/dom/utils/icon-mask'

import { TRANSPARENT } from '@notes/shared/constants/themes'
import { RADIUS, OPACITY } from '@notes/shared/constants/theme'
import { FILE_LINK_LIVE_CLASS, FILE_MISSING_CLASS } from '@notes/shared/constants/file-links'
import { ATTACH_FILE_ICON_PATH, HIDE_IMAGE_ICON_PATH } from '@notes/shared/constants/icon-paths'

import { WIKI_LINK_ANCHOR_SEPARATOR } from '@notes/shared/constants/wiki-links'
import { NOTE_NODES, WIKI_LINK_MARK_LENGTH } from '@notes/shared/constants/note-syntax'
import { EMBED_LIVE_CLASS, EMBED_LIVE_NOTE_CLASS, EMBED_MARKER } from '@notes/shared/constants/embeds'
import { FILE_KINDS } from '@notes/shared/constants/file-types'
import { buildBorder } from '@notes/editor/dom/css-values'

const toRange = (node, text, offset) => {
    const isEmbed = node.name === NOTE_NODES.WIKI_EMBED
    const linkStart = node.from + offset + (isEmbed ? EMBED_MARKER.length : 0)
    const target = node.node.getChild(NOTE_NODES.WIKI_LINK_TARGET)
    const linkText = text.slice(target.from + offset, target.to + offset)
    const to = node.to + offset

    const anchorIndex = linkText.indexOf(WIKI_LINK_ANCHOR_SEPARATOR)
    const head = anchorIndex === -1 ? linkText : linkText.slice(0, anchorIndex)
    const separatorIndex = head.lastIndexOf('/')

    const labelFrom = node.node.getChild(NOTE_NODES.WIKI_LINK_ALIAS)
        ? linkStart + WIKI_LINK_MARK_LENGTH + linkText.length + 1
        : linkStart + WIKI_LINK_MARK_LENGTH + (separatorIndex === -1 ? 0 : separatorIndex + 1)

    return {
        from: isEmbed ? linkStart - EMBED_MARKER.length : linkStart,
        to,
        linkText,
        labelFrom,
        labelTo: to - WIKI_LINK_MARK_LENGTH,
        isEmbed
    }
}

export const findWikiLinkRanges = (tree, text, from = 0, to = text.length) => {
    const ranges = []

    tree.iterate({
        from,
        to,
        enter: (node) => {
            if (node.name !== NOTE_NODES.WIKI_LINK && node.name !== NOTE_NODES.WIKI_EMBED) return
            if (node.from < from || node.to > to) return false

            ranges.push(toRange(node, text, -from))
            return false
        }
    })

    return ranges
}

const targetRange = (embedFrom, linkText) => {
    const from = embedFrom + EMBED_MARKER.length + WIKI_LINK_MARK_LENGTH

    return { from, to: from + linkText.length }
}

export const findOwnLine = (text, from, to) => {
    const lineFrom = text.lastIndexOf('\n', from - 1) + 1
    const nextBreak = text.indexOf('\n', to)
    const lineTo = nextBreak === -1 ? text.length : nextBreak
    const isAlone = !text.slice(lineFrom, from).trim() && !text.slice(to, lineTo).trim()

    return isAlone ? { from: lineFrom, to: lineTo } : null
}

const buildMediaWidget = ({ name, kind, page }, url, linkText, size) => {
    if (kind === FILE_KINDS.IMAGE) return new ImageWidget(url, linkText, size)
    if (kind === FILE_KINDS.PDF) return new PdfWidget(url, name, page)

    return new MediaWidget(kind, url, size)
}

export const decorateWikiLinks = (source) => {
    const { text, ranges, codeRanges, wikiLinkRanges, resolvedLinks, selection, mediaMap, noteEmbeds } = source

    for (const { from, to, linkText, labelFrom, labelTo, isEmbed } of wikiLinkRanges) {
        if (overlapsAny(from, to, codeRanges)) continue

        const resolved = isSameNoteTarget(linkText) || resolvedLinks.get(linkText) !== false
        const media = isEmbed ? parseEmbedMedia(linkText.trim()) : null
        const mediaKind = media?.kind ?? null
        const isPendingKind = mediaKind && mediaKind !== FILE_KINDS.PDF
        const isEmbedTarget = isEmbed && (resolved || !!isPendingKind || !!mediaMap?.get(media?.name))
        const isFileTarget = !resolved && !isEmbedTarget && isFileLinkTarget(linkText)
        const className = isFileTarget
            ? FILE_LINK_LIVE_CLASS
            : isEmbedTarget ? EMBED_LIVE_CLASS : resolved ? 'cm-live-wikilink' : 'cm-live-wikilink-broken'

        if (isRangeSelected(selection, from, to)) {
            ranges.push(Decoration.mark({ class: className }).range(from, to))
            continue
        }

        const noteHtml = isEmbed && !mediaKind && noteEmbeds?.get(linkText)
        const line = noteHtml && findOwnLine(text, from, to)

        if (line) {
            const widget = new NoteEmbedWidget(noteHtml)
            ranges.push(Decoration.replace({ widget, block: true }).range(line.from, line.to))
            continue
        }

        const mediaUrl = media && mediaMap?.get(media.name)

        if (mediaUrl) {
            const { size } = parseImageAlias(text.slice(labelFrom, labelTo))
            ranges.push(Decoration.replace({ widget: buildMediaWidget(media, mediaUrl, linkText, size) }).range(from, to))
            continue
        }

        if (mediaKind && mediaUrl === null) {
            ranges.push(Decoration.replace({ widget: new MissingFileWidget(media.name) }).range(from, to))
            continue
        }

        const mediaPending = isEmbedTarget && !resolved && !mediaMap?.has(media?.name)

        if (mediaPending) {
            ranges.push(Decoration.replace({}).range(from, to))
            continue
        }

        const shown = media && !parseImageAlias(text.slice(labelFrom, labelTo)).label
            ? targetRange(from, linkText)
            : { from: labelFrom, to: labelTo }

        if (from < shown.from) ranges.push(Decoration.replace({}).range(from, shown.from))
        if (shown.from < shown.to) ranges.push(Decoration.mark({ class: className }).range(shown.from, shown.to))
        if (shown.to < to) ranges.push(Decoration.replace({}).range(shown.to, to))
    }
}

const ATTACH_FILE_MASK = buildIconMaskUrl(ATTACH_FILE_ICON_PATH)
const HIDE_IMAGE_MASK = buildIconMaskUrl(HIDE_IMAGE_ICON_PATH)

export const wikiLinksTheme = ({ colors }) => ({
    [`.${EMBED_LIVE_NOTE_CLASS}`]: { whiteSpace: 'normal' },
    '.cm-live-wikilink': { color: colors.accentText, fontWeight: 'bold' },
    [`.${EMBED_LIVE_CLASS}`]: { color: colors.accentText, fontWeight: 'bold', fontStyle: 'italic' },
    [`.${FILE_LINK_LIVE_CLASS}, .${FILE_MISSING_CLASS}`]: {
        color: colors.onBackground,
        padding: '1px 6px',
        cursor: 'pointer',
        backgroundColor: colors.surface,
        borderRadius: `${RADIUS.sm}px`,
        border: buildBorder(colors.onBackground + TRANSPARENT[5])
    },
    [`.${FILE_LINK_LIVE_CLASS}::before, .${FILE_MISSING_CLASS}::before`]: {
        content: '""',
        display: 'inline-block',
        width: '1em',
        height: '1em',
        marginRight: '2px',
        verticalAlign: '-0.2em',
        backgroundColor: 'currentColor',
        opacity: OPACITY.secondary,
        mask: `${ATTACH_FILE_MASK} center / contain no-repeat`,
        WebkitMask: `${ATTACH_FILE_MASK} center / contain no-repeat`
    },
    [`.${FILE_MISSING_CLASS}::before`]: {
        mask: `${HIDE_IMAGE_MASK} center / contain no-repeat`,
        WebkitMask: `${HIDE_IMAGE_MASK} center / contain no-repeat`
    },
    '.cm-live-wikilink-broken': {
        color: colors.onBackground,
        opacity: OPACITY.secondary,
        textDecoration: 'underline dashed'
    }
})

export const fileLinkPress = (onPressRef) => EditorView.domEventHandlers({
    mousedown: (event, view) => {
        if (view.hasFocus || !event.target.closest?.(`.${FILE_LINK_LIVE_CLASS}`)) return false

        const position = view.posAtCoords({ x: event.clientX, y: event.clientY })
        if (position === null) return false

        const range = findWikiLinkRanges(fullSyntaxTree(view.state), view.state.doc.toString())
            .find(({ from, to, linkText }) => position >= from && position <= to && isFileLinkTarget(linkText))
        if (!range) return false

        event.preventDefault()
        onPressRef.current?.(buildFileLinkUrl(range.linkText))
        return true
    }
})
