import { repositoryEngine } from '@/shared/utils/repository-engine'

export const readState = async (rootPath, name, fallback) => {
    const raw = await repositoryEngine.stateRead(rootPath, name)

    return raw ? JSON.parse(raw) : fallback
}

export const writeState = (rootPath, name, data) => (
    repositoryEngine.stateWrite(rootPath, name, JSON.stringify(data))
)

export const deleteState = (rootPath, name) => repositoryEngine.stateDelete(rootPath, name)
