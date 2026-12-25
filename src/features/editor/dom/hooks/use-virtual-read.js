import { useEffect, useMemo, useRef } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { embedPdfLinks } from './use-pdf-embeds'
import { replaceBacklinks } from './use-chunked-preview'
import { createWindowRenderer } from '../virtual-read/window-renderer'
import { createVirtualReader } from '../virtual-read/virtual-reader'
import { createScrollObserver } from '../virtual-read/scroll-observer'
import { findHeadingElement, locateHeading } from '../virtual-read/heading-target'
import { highlight } from '../markdown-dom-anchor-target'
import { readBlocks } from '../virtual-read/footnotes'
import { readDocumentRanges } from '../virtual-read/document-ranges'
import { logError } from '@/shared/utils/log-error'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { HEADING_SETTLE_MS, MAX_RENDERED_WINDOWS } from '../constants/virtual-read'

export const useVirtualRead = ({
    previewRef,
    viewRef,
    valueRef,
    readIndex,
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
        read: async (ranges) => readDocumentRanges(viewRef.current, valueRef.current, readIndex, ranges)
    } : null), [readIndex, viewRef, valueRef])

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

            highlight(heading)
            setTimeout(() => heading.isConnected && heading.scrollIntoView({ block: 'center' }), HEADING_SETTLE_MS)
        })
    }, [readIndex, anchor, headingIndex, jumpNonce])
}
