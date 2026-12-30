import { repositoryEngine } from '@/shared/utils/repository-engine'

import { INDEX_PROGRESS_EVENT } from '@/shared/constants/repository-index'

export const createIndexProgressTracker = (addListener) => (repositoryId, onProgress) => {
    const byFolder = new Map()

    const subscription = addListener(INDEX_PROGRESS_EVENT, (event) => {
        if (event.repositoryId !== repositoryId || !event.total) return

        byFolder.set(event.folderPath, { done: event.done, total: event.total })

        const folders = [...byFolder.values()]
        const done = folders.reduce((sum, folder) => sum + folder.done, 0)
        const total = folders.reduce((sum, folder) => sum + folder.total, 0)

        onProgress(done, total)
    })

    return () => subscription.remove()
}

export const trackIndexProgress = createIndexProgressTracker(
    (name, listener) => repositoryEngine.addListener(name, listener)
)
