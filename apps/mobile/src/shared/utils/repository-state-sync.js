let revision = 0
let queue = Promise.resolve()
const listeners = new Set()

const noop = () => {}

export const getStateRevision = () => revision

export const subscribeStateRevision = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

export const queueStateTask = (task) => {
    const result = queue.then(task)

    queue = result.catch(noop)

    return result
}

const nextTick = () => new Promise((resolve) => {
    setTimeout(resolve, 0)
})

const bumpStateRevision = () => {
    revision += 1
    listeners.forEach((listener) => listener())
}

export const runStateRewrite = async (operation) => {
    try {
        return await queueStateTask(operation)
    } finally {
        bumpStateRevision()
        await nextTick()
        await queueStateTask(noop)
    }
}
