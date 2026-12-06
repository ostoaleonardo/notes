import { randomUUID } from 'expo-crypto'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { DEFAULT_HISTORY_SETTINGS } from '@/shared/utils/history-settings'

export const readVersions = async (rootPath, notePath) => {
    const raw = await repositoryEngine.versionsRead(rootPath, notePath)

    return raw ? JSON.parse(raw) : []
}

export const writeVersions = (rootPath, notePath, versions) => (
    repositoryEngine.versionsWrite(rootPath, notePath, JSON.stringify(versions))
)

export const deleteVersions = (rootPath, notePath) => repositoryEngine.versionsDelete(rootPath, notePath)

export const commitVersion = (rootPath, notePath, title, content, limits = DEFAULT_HISTORY_SETTINGS) => (
    repositoryEngine.versionsCommit(
        rootPath,
        notePath,
        title,
        content,
        randomUUID(),
        Date.now(),
        limits.maxVersions,
        limits.maxAgeMs
    )
)

export const migrateLegacyVersions = (rootPath, folderPath) => (
    repositoryEngine.versionsMigrateLegacy(rootPath, folderPath)
)
