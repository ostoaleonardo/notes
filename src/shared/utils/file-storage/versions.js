import { randomUUID } from 'expo-crypto'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { DEFAULT_HISTORY_SETTINGS } from '@/shared/utils/history-settings'

export const readVersions = async (repositoryId, notePath) => {
    const raw = await repositoryEngine.versionsRead(repositoryId, notePath)

    return raw ? JSON.parse(raw) : []
}

export const writeVersions = (repositoryId, notePath, versions) => (
    repositoryEngine.versionsWrite(repositoryId, notePath, JSON.stringify(versions))
)

export const deleteVersions = (repositoryId, notePath) => repositoryEngine.versionsDelete(repositoryId, notePath)

export const commitVersion = (repositoryId, notePath, title, content, limits = DEFAULT_HISTORY_SETTINGS) => (
    repositoryEngine.versionsCommit(
        repositoryId,
        notePath,
        title,
        content,
        randomUUID(),
        Date.now(),
        limits.maxVersions,
        limits.maxAgeMs
    )
)

export const migrateLegacyVersions = (repositoryId, folderPath) => (
    repositoryEngine.versionsMigrateLegacy(repositoryId, folderPath)
)
