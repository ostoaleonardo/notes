import { useCallback, useEffect, useMemo, useRef } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { embedPdfLinks } from './use-pdf-embeds'
import { replaceBacklinks } from './use-chunked-preview'
import { createWindowRenderer } from '../virtual-read/window-renderer'
import { createVirtualReader } from '../virtual-read/virtual-reader'
import { createScrollObserver } from '../virtual-read/scroll-observer'
import { findHeadingElement, locateHeading } from '../virtual-read/heading-target'
import { highlight } from '../markdown-dom-anchor-target'
import { findFootnoteElement, locateFootnote, parseFootnoteLink } from '../footnote-target'
import { readBlocks } from '../virtual-read/footnotes'
import { readDocumentRanges } from '../virtual-read/document-ranges'
import { logError } from '@/shared/utils/log-error'
import { scrollToElement } from '../utils/scroll-to-element'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { MAX_RENDERED_WINDOWS, SETTLE_TICK_MS, SETTLE_TICKS } from '../constants/virtual-read'

const focusElement = (element) => {
    highlight(element)

    let ticks = 0
    const timer = setInterval(() => {
        ticks += 1

        if (element.isConnected) scrollToElement(element)
        if (ticks >= SETTLE_TICKS || !element.isConnected) clearInterval(timer)
    }, SETTLE_TICK_MS)
}

export const useVirtualRead = ({
    previewRef,
    viewRef,
    readIndex,
    readRemote,
    target,
    services,
    linkVersion,
    readVersion,
    backlinksHtml,
    onFirstRender
}) => {
    const servicesRef = useLatestRef(services)
    const onFirstRenderRef = useLatestRef(onFirstRender)
    const backlinksRef = useLatestRef(backlinksHtml)
    const controls = useRef(null)
    const source = useMemo(() => (readIndex ? {
        definitions: readIndex.definitions,
        footnotes: readIndex.footnotes,
        read: (ranges) => readDocumentRanges({ view: viewRef.current, readIndex, ranges, readRemote })
    } : null), [readIndex, viewRef, readRemote])

    useEffect(() => {
        const container = previewRef.current
        if (!container || !source) return undefined

        const renderer = createWindowRenderer({ source, services: () => servicesRef.current })
        let reported = false

        const reader = createVirtualReader({
            container,
            blocks: readBlocks(readIndex),
            renderWindow: renderer.render,
            createObserver: createScrollObserver,
            maxRendered: MAX_RENDERED_WINDOWS,
            onRendered: (element, isCancelled) => {
                embedPdfLinks([...element.children], isCancelled)

                if (!reported) {
                    reported = true
                    onFirstRenderRef.current?.()
                }
            },
            onError: (error) => logError(LOG_MESSAGES.ERROR_RESOLVING_READ_CONTEXT, error)
        })

        replaceBacklinks(container, backlinksRef.current)
        controls.current = { renderer, reader }

        return () => {
            reader.destroy()
            controls.current = null
        }
    }, [previewRef, source, readIndex, servicesRef, onFirstRenderRef, backlinksRef])

    useEffect(() => {
        controls.current?.renderer.reset()
        controls.current?.reader.refresh()
    }, [linkVersion, readVersion])

    useEffect(() => {
        const container = previewRef.current

        if (container && source) replaceBacklinks(container, backlinksHtml)
    }, [previewRef, source, backlinksHtml])

    const handled = useRef(null)
    const { anchor, headingIndex, jumpNonce } = target

    useEffect(() => {
        if (!readIndex || !controls.current) return

        const key = `${jumpNonce}:${anchor}:${headingIndex}`

        if ((!anchor && headingIndex == null) || handled.current === key) return

        const location = locateHeading(readIndex.headings, { anchor, headingIndex })

        if (!location) return

        handled.current = key

        controls.current.reader.reveal(location.block, (element) => {
            const heading = findHeadingElement(element, location)

            if (!heading) return

            focusElement(heading)
        })
    }, [readIndex, anchor, headingIndex, jumpNonce])

    const revealFootnote = useCallback((hash) => {
        const link = parseFootnoteLink(hash)
        const location = link && readIndex && locateFootnote(link, readIndex)

        if (!location || !controls.current) return false

        return controls.current.reader.reveal(location.block, (element) => {
            const found = findFootnoteElement(element, link)

            if (found) focusElement(found)
        })
    }, [readIndex])

    return { revealFootnote }
}
