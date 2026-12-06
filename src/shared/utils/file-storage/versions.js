import { randomUUID } from 'expo-crypto'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { DEFAULT_HISTORY_SETTINGS } from '@/shared/utils/history-settings'

export const readVersions = async (rootUri, notePath) => {
    const raw = await repositoryEngine.versionsRead(rootUri, notePath)

    return raw ? JSON.parse(raw) : []
}

export const writeVersions = (rootUri, notePath, versions) => (
    repositoryEngine.versionsWrite(rootUri, notePath, JSON.stringify(versions))
)

export const deleteVersions = (rootUri, notePath) => repositoryEngine.versionsDelete(rootUri, notePath)

export const commitVersion = (rootUri, notePath, title, content, limits = DEFAULT_HISTORY_SETTINGS) => (
    repositoryEngine.versionsCommit(
        rootUri,
        notePath,
        title,
        content,
        randomUUID(),
        Date.now(),
        limits.maxVersions,
        limits.maxAgeMs
    )
)

export const migrateLegacyVersions = (folderUri, rootUri, folderPath) => (
    repositoryEngine.versionsMigrateLegacy(rootUri, folderPath)
)
