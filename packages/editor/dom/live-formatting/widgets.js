import { WidgetType } from '@codemirror/view'

import { filePressFacet } from './file-press'
import { renderPdfPage } from '../pdf-render'
import { embedPdfLinks } from '../hooks/use-pdf-embeds'

import { buildFileLinkUrl } from '@notes/shared/utils/file-links'
import { FILE_MISSING_CLASS } from '@notes/shared/constants/file-links'
import { sanitizeHtml } from '@notes/shared/utils/sanitize-html'

import {
    EMBED_LIVE_MEDIA_CLASS,
    EMBED_LIVE_NOTE_CLASS,
    EMBED_LIVE_PDF_CLASS,
    EMBED_PDF_ESTIMATED_HEIGHT,
    EMBED_PLAYER_PRELOAD,
    EMBED_VIDEO_FRAME_FRAGMENT
} from '@notes/shared/constants/embeds'
import { FILE_KINDS } from '@notes/shared/constants/file-types'

const moveCursorTo = (view, element) => {
    view.dispatch({ selection: { anchor: view.posAtDOM(element) }, scrollIntoView: true })
    view.focus()
}

export class HtmlWidget extends WidgetType {
    constructor(html, className) {
        super()
        this.html = html
        this.className = className
    }

    eq(other) {
        return other.html === this.html && other.className === this.className
    }

    toDOM(view) {
        const container = document.createElement('div')
        container.className = this.className
        container.innerHTML = sanitizeHtml(this.html)

        container.addEventListener('mousedown', (event) => {
            event.preventDefault()
            moveCursorTo(view, container)
        })

        return container
    }
}

export class MissingFileWidget extends WidgetType {
    constructor(name) {
        super()
        this.name = name
    }

    eq(other) {
        return other.name === this.name
    }

    toDOM() {
        const chip = document.createElement('span')
        chip.className = FILE_MISSING_CLASS
        chip.textContent = this.name
        return chip
    }
}

export class NoteEmbedWidget extends WidgetType {
    constructor(html) {
        super()
        this.html = html
    }

    eq(other) {
        return other.html === this.html
    }

    toDOM(view) {
        const container = document.createElement('div')
        container.className = `markdown-preview ${EMBED_LIVE_NOTE_CLASS}`
        container.innerHTML = sanitizeHtml(this.html)

        container.addEventListener('mousedown', (event) => {
            event.preventDefault()
            const link = event.target.closest('a')

            if (link) {
                view.state.facet(filePressFacet)?.current?.(link.getAttribute('href'))
                return
            }

            moveCursorTo(view, container)
        })
        container.addEventListener('click', (event) => event.preventDefault())
        embedPdfLinks([container])

        return container
    }
}

const applySize = (element, size) => (
    Object.entries(size ?? {}).forEach(([name, value]) => element.setAttribute(name, value))
)

const isSameSize = (a, b) => a?.width === b?.width && a?.height === b?.height

export class ImageWidget extends WidgetType {
    constructor(src, alt, size = null) {
        super()
        this.src = src
        this.alt = alt
        this.size = size
    }

    eq(other) {
        return other.src === this.src && other.alt === this.alt && isSameSize(other.size, this.size)
    }

    toDOM() {
        const img = document.createElement('img')
        img.className = 'cm-live-image'
        img.src = this.src
        img.alt = this.alt
        applySize(img, this.size)
        return img
    }
}

export class MediaWidget extends WidgetType {
    constructor(kind, src, size = null) {
        super()
        this.kind = kind
        this.src = src
        this.size = size
    }

    eq(other) {
        return other.kind === this.kind && other.src === this.src && isSameSize(other.size, this.size)
    }

    toDOM() {
        const isAudio = this.kind === FILE_KINDS.AUDIO
        const player = document.createElement(isAudio ? 'audio' : 'video')
        player.className = EMBED_LIVE_MEDIA_CLASS
        player.controls = true
        if (!isAudio) applySize(player, this.size)
        player.preload = EMBED_PLAYER_PRELOAD
        player.src = isAudio ? this.src : this.src + EMBED_VIDEO_FRAME_FRAGMENT
        return player
    }
}

export class PdfWidget extends WidgetType {
    constructor(src, name, page) {
        super()
        this.src = src
        this.name = name
        this.page = page
    }

    eq(other) {
        return other.src === this.src && other.page === this.page
    }

    get estimatedHeight() {
        return EMBED_PDF_ESTIMATED_HEIGHT
    }

    toDOM(view) {
        const container = document.createElement('div')
        container.className = EMBED_LIVE_PDF_CLASS
        container.dataset.name = this.name
        container.addEventListener('click', () => {
            view.state.facet(filePressFacet)?.current?.(buildFileLinkUrl(this.name))
        })

        renderPdfPage(container, this.src, this.page)
            .then((canvas) => {
                container.appendChild(canvas)
                view.requestMeasure()
            })
            .catch(() => { container.textContent = this.name })

        return container
    }
}

export class CheckboxWidget extends WidgetType {
    constructor(checked, from, to) {
        super()
        this.checked = checked
        this.from = from
        this.to = to
    }

    eq(other) {
        return other.checked === this.checked && other.from === this.from && other.to === this.to
    }

    toDOM(view) {
        const input = document.createElement('input')
        input.type = 'checkbox'
        input.className = 'cm-live-checkbox'
        input.checked = this.checked

        input.addEventListener('mousedown', (event) => event.preventDefault())
        input.addEventListener('change', () => {
            view.dispatch({ changes: { from: this.from, to: this.to, insert: this.checked ? '[ ]' : '[x]' } })
        })

        return input
    }
}
