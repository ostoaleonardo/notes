let revision = 0
const listeners = new Set()
const pendingTasks = new Set()

export const getStateRevision = () => revision

export const subscribeStateRevision = (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

export const trackStateTask = (task) => {
    const settle = () => pendingTasks.delete(task)

    pendingTasks.add(task)
    task.then(settle, settle)

    return task
}

const nextTick = () => new Promise((resolve) => {
    setTimeout(resolve, 0)
})

const flushStateTasks = () => Promise.allSettled(pendingTasks)

const bumpStateRevision = () => {
    revision += 1
    listeners.forEach((listener) => listener())
}

export const runStateRewrite = async (operation) => {
    await flushStateTasks()

    try {
        return await operation()
    } finally {
        bumpStateRevision()
        await nextTick()
        await flushStateTasks()
    }
}
