let prompt = null
const listeners = new Set()

export const registerLinkUpdatePrompt = (handlers) => {
    prompt = handlers

    return () => {
        if (prompt === handlers) prompt = null
    }
}

export const subscribeRewrittenNotes = (listener) => {
    listeners.add(listener)

    return () => {
        listeners.delete(listener)
    }
}

export const linkUpdateChannel = {
    confirm: (count) => prompt?.confirm(count) ?? Promise.resolve(false),
    reportFailure: (paths) => prompt?.reportFailure(paths),
    publish: (saved) => listeners.forEach((listener) => listener(saved))
}
