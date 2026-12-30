import { repositoryEngine } from '@/shared/utils/repository-engine'

export const readVersions = async (repositoryId, notePath) => {
    const raw = await repositoryEngine.versionsRead(repositoryId, notePath)

    return raw ? JSON.parse(raw) : []
}

export const writeVersions = (repositoryId, notePath, versions) => (
    repositoryEngine.versionsWrite(repositoryId, notePath, JSON.stringify(versions))
)

export const deleteVersions = (repositoryId, notePath) => repositoryEngine.versionsDelete(repositoryId, notePath)

export const commitVersion = (repositoryId, notePath, title, content, limits) => (
    repositoryEngine.versionsCommit(
        repositoryId,
        notePath,
        title,
        content,
        limits?.maxVersions ?? null,
        limits?.maxAgeMs ?? null
    )
)

export const migrateLegacyVersions = (repositoryId, folderPath) => (
    repositoryEngine.versionsMigrateLegacy(repositoryId, folderPath)
)
