import { useCallback, useEffect, useMemo, useRef } from 'react'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { embedPdfLinks } from './use-pdf-embeds'

import { BACKLINKS_CLASS } from '@notes/shared/constants/backlinks'
import { CHUNK_DELAY_MS, CHUNK_SLICE_MS } from '@notes/editor/dom/constants/read-chunks'

const NO_FLUSH = () => {}

const scheduleNext = (callback) => {
    const id = setTimeout(callback, CHUNK_DELAY_MS)

    return () => clearTimeout(id)
}

export const replaceBacklinks = (container, backlinksHtml) => {
    container.querySelectorAll(`:scope > .${BACKLINKS_CLASS}`).forEach((node) => node.remove())

    if (backlinksHtml) container.insertAdjacentHTML('beforeend', backlinksHtml)
}

export const useChunkedPreview = ({ previewRef, reader, backlinksHtml, onComplete }) => {
    const flushRef = useRef(NO_FLUSH)
    const completedRef = useRef(false)
    const backlinksRef = useLatestRef(backlinksHtml)
    const onCompleteRef = useLatestRef(onComplete)


    const isChunked = !!reader && reader.count > 1
    const inlineBacklinks = isChunked ? '' : backlinksHtml || ''

    const firstHtml = useMemo(
        () => (reader && reader.count > 0 ? reader.render(0) + inlineBacklinks : ''),
        [reader, inlineBacklinks]
    )

    useEffect(() => {
        completedRef.current = false
        flushRef.current = NO_FLUSH

        const container = previewRef.current
        if (!container || !isChunked) return undefined

        const progress = { index: 1 }
        let cancelled = false
        let cancelSchedule = NO_FLUSH

        const appendNext = () => {
            const before = container.lastElementChild

            container.insertAdjacentHTML('beforeend', reader.render(progress.index))
            progress.index += 1

            const added = []
            for (let node = before ? before.nextElementSibling : container.firstElementChild; node; node = node.nextElementSibling) {
                added.push(node)
            }

            embedPdfLinks(added, () => cancelled)
        }

        const finish = () => {
            completedRef.current = true
            flushRef.current = NO_FLUSH
            replaceBacklinks(container, backlinksRef.current)
            onCompleteRef.current?.()
        }

        const step = () => {
            if (cancelled) return

            if (progress.index >= reader.count) {
                finish()
                return
            }

            const deadline = performance.now() + CHUNK_SLICE_MS

            do appendNext()
            while (progress.index < reader.count && performance.now() < deadline)

            cancelSchedule = scheduleNext(step)
        }

        flushRef.current = () => {
            cancelSchedule()

            while (progress.index < reader.count && !cancelled) appendNext()

            if (!cancelled && !completedRef.current) finish()
        }

        cancelSchedule = scheduleNext(step)

        return () => {
            cancelled = true
            cancelSchedule()
            flushRef.current = NO_FLUSH
        }
    }, [previewRef, reader, firstHtml, isChunked, backlinksRef, onCompleteRef])

    useEffect(() => {
        const container = previewRef.current

        if (container && isChunked && completedRef.current) replaceBacklinks(container, backlinksHtml)
    }, [previewRef, isChunked, backlinksHtml])

    const flushAll = useCallback(() => flushRef.current(), [])

    return { firstHtml, flushAll }
}
