import { repositoryEngine } from '@/shared/utils/repository-engine'

export const readState = async (repositoryId, name, fallback) => {
    const raw = await repositoryEngine.stateRead(repositoryId, name)

    return raw ? JSON.parse(raw) : fallback
}

export const writeState = (repositoryId, name, data) => (
    repositoryEngine.stateWrite(repositoryId, name, JSON.stringify(data))
)

export const deleteState = (repositoryId, name) => repositoryEngine.stateDelete(repositoryId, name)

export const updateState = async (repositoryId, name, action) => JSON.parse(
    await repositoryEngine.stateUpdate(repositoryId, name, JSON.stringify(action))
)
