import { DOM_EMITTED_VALUES_LIMIT } from '@notes/editor/dom/constants/editor-sync'

export const rememberEmittedValue = (emitted, value) => {
    emitted.delete(value)
    emitted.add(value)
    if (emitted.size > DOM_EMITTED_VALUES_LIMIT) emitted.delete(emitted.values().next().value)
}

export const withEmittedValue = (emitted, value) => {
    const next = new Set(emitted)
    rememberEmittedValue(next, value)
    return next
}
