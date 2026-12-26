import { READ_BLOCK_MAX_BYTES, READ_BLOCK_TARGET_BYTES, VIRTUAL_READ_MIN_CHARS } from '../constants/virtual-read'

let entry = null

export const loadReadIndex = (text, scan) => {
    if (entry?.text === text) return entry.promise

    const current = {
        text,
        promise: scan(text, READ_BLOCK_TARGET_BYTES, READ_BLOCK_MAX_BYTES)
    }

    current.promise.catch(() => {
        if (entry === current) entry = null
    })

    entry = current

    return current.promise
}

export const prefetchReadIndex = (text, scan) => {
    if (text && text.length >= VIRTUAL_READ_MIN_CHARS) loadReadIndex(text, scan).catch(() => {})
}
