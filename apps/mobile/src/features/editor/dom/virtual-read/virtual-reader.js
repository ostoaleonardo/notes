import { SCROLL_BLOCK, scrollToElement } from '../utils/scroll-to-element'

import {
    WINDOW_ATTRIBUTE,
    WINDOW_CLASS,
    WINDOW_LOAD_TIMEOUT_MS,
    WINDOW_START_ATTRIBUTE
} from '../constants/virtual-read'

const STATUS = { IDLE: 'idle', LOADING: 'loading', RENDERED: 'rendered' }

const createWindow = (block, index) => {
    const element = document.createElement('div')

    element.className = WINDOW_CLASS
    element.setAttribute(WINDOW_ATTRIBUTE, String(index))
    element.setAttribute(WINDOW_START_ATTRIBUTE, String(block.start))
    element.style.height = `${block.lineCount}lh`

    return element
}

class LoadTimeout extends Error {}

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new LoadTimeout('window load timed out')), ms)

    promise.then(resolve, reject).finally(() => clearTimeout(timer))
})

export const createVirtualReader = ({
    container,
    blocks,
    renderWindow,
    createObserver,
    maxRendered,
    onRendered,
    onError
}) => {
    const windows = blocks.map((block, index) => ({
        block,
        index,
        element: createWindow(block, index),
        status: STATUS.IDLE,
        stale: false,
        failed: false,
        timeouts: 0,
        generation: 0
    }))
    const visible = new Set()
    let destroyed = false

    container.replaceChildren(...windows.map((entry) => entry.element))

    const unrender = (entry) => {
        entry.generation += 1
        entry.stale = false
        entry.element.style.height = `${entry.element.offsetHeight}px`
        entry.element.replaceChildren()
        entry.status = STATUS.IDLE
    }

    const evict = (keep) => {
        const rendered = windows.filter((entry) => entry.status === STATUS.RENDERED && !visible.has(entry))
        const excess = windows.filter((entry) => entry.status === STATUS.RENDERED).length - maxRendered

        rendered
            .sort((a, b) => Math.abs(b.index - keep) - Math.abs(a.index - keep))
            .slice(0, Math.max(excess, 0))
            .forEach(unrender)
    }

    const needsLoad = (entry) => !entry.failed && (entry.status === STATUS.IDLE || entry.stale)

    const show = (entry, generation, html) => {
        if (destroyed || entry.generation !== generation) return

        entry.generation += 1
        const shown = entry.generation

        entry.element.style.height = ''
        entry.element.innerHTML = html
        entry.status = STATUS.RENDERED
        entry.timeouts = 0
        onRendered?.(entry.element, () => destroyed || entry.generation !== shown)
        settleReveal(entry)
        evict(entry.index)
    }

    const load = async (entry) => {
        entry.status = entry.status === STATUS.RENDERED ? STATUS.RENDERED : STATUS.LOADING
        entry.stale = false
        const generation = entry.generation

        try {
            const shown = renderWindow(entry.block).then((html) => show(entry, generation, html))

            await withTimeout(shown, WINDOW_LOAD_TIMEOUT_MS * 2 ** entry.timeouts)
        } catch (error) {
            if (entry.generation === generation && entry.status === STATUS.LOADING) entry.status = STATUS.IDLE
            if (error instanceof LoadTimeout) entry.timeouts += 1
            else entry.failed = true
            onError?.(error)
        }
    }

    let reveal = null

    const settleReveal = (entry) => {
        if (reveal?.index !== entry.index) return

        const { onReady } = reveal
        reveal = null
        onReady(entry.element)
    }

    let pumping = false

    const pump = async () => {
        if (pumping) return

        pumping = true

        while (!destroyed) {
            const next = [...visible].filter(needsLoad).sort((a, b) => a.index - b.index)[0]

            if (!next) break

            await load(next)
        }

        pumping = false
    }

    const observer = createObserver((entries) => {
        entries.forEach((change) => {
            const entry = windows[Number(change.target.getAttribute(WINDOW_ATTRIBUTE))]

            if (change.isIntersecting) {
                visible.add(entry)
            } else {
                visible.delete(entry)
                entry.failed = false
                entry.timeouts = 0
            }
        })

        pump()
    })

    windows.forEach((entry) => observer.observe(entry.element))

    return {
        reveal: (index, onReady) => {
            const entry = windows[index]

            if (!entry) return false

            scrollToElement(entry.element, SCROLL_BLOCK.START)

            if (entry.status === STATUS.RENDERED && !entry.stale) onReady(entry.element)
            else reveal = { index, onReady }

            return true
        },
        refresh: () => {
            windows.forEach((entry) => {
                if (entry.status === STATUS.RENDERED) entry.stale = true
            })
            pump()
        },
        destroy: () => {
            destroyed = true
            observer.disconnect()
            visible.clear()
        }
    }
}
