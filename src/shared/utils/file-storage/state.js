import { repositoryEngine } from '@/shared/utils/repository-engine'

export const readState = async (rootUri, name, fallback) => {
    const raw = await repositoryEngine.stateRead(rootUri, name)

    return raw ? JSON.parse(raw) : fallback
}

export const writeState = (rootUri, name, data) => (
    repositoryEngine.stateWrite(rootUri, name, JSON.stringify(data))
)

export const deleteState = (rootUri, name) => repositoryEngine.stateDelete(rootUri, name)
