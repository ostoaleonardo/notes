import { useCallback, useEffect, useMemo, useRef } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { embedPdfLinks } from './use-pdf-embeds'
import { replaceBacklinks } from './use-chunked-preview'
import { createWindowRenderer } from '../virtual-read/window-renderer'
import { createVirtualReader } from '../virtual-read/virtual-reader'
import { createScrollObserver } from '../virtual-read/scroll-observer'
import { findHeadingElement } from '../virtual-read/heading-target'
import { highlight } from '../markdown-dom-anchor-target'
import { findFootnoteElement, hasFootnote, locateFootnote, parseFootnoteLink } from '../footnote-target'
import { readBlocks } from '../virtual-read/footnotes'
import { logError } from '@notes/shared/utils/log-error'
import { scrollToElement } from '../utils/scroll-to-element'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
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
    readIndex,
    readWindow,
    readHeading,
    readFootnoteBlock,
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
    const readHeadingRef = useLatestRef(readHeading)
    const readFootnoteBlockRef = useLatestRef(readFootnoteBlock)
    const source = useMemo(() => (readIndex ? { read: readWindow } : null), [readIndex, readWindow])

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
        if (!readIndex || !controls.current) return undefined

        const key = `${jumpNonce}:${anchor}:${headingIndex}`

        if ((!anchor && headingIndex == null) || handled.current === key) return undefined

        let cancelled = false

        readHeadingRef.current(anchor ?? null, headingIndex ?? null)
            .then((location) => {
                if (cancelled || !location || !controls.current) return

                handled.current = key

                controls.current.reader.reveal(location.block, (element) => {
                    const heading = findHeadingElement(element, location)

                    if (heading) focusElement(heading)
                })
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_RESOLVING_READ_CONTEXT, error))

        return () => {
            cancelled = true
        }
    }, [readIndex, anchor, headingIndex, jumpNonce, readHeadingRef])

    const revealFootnote = useCallback((hash) => {
        const link = parseFootnoteLink(hash)
        const current = controls.current

        if (!link || !readIndex || !current || !hasFootnote(link, readIndex)) return false

        locateFootnote(link, readIndex, readFootnoteBlockRef.current)
            .then(({ block }) => {
                if (controls.current !== current) return

                current.reader.reveal(block, (element) => {
                    const found = findFootnoteElement(element, link)

                    if (found) focusElement(found)
                })
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_RESOLVING_READ_CONTEXT, error))

        return true
    }, [readIndex, readFootnoteBlockRef])

    return { revealFootnote }
}
