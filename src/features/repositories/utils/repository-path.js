import { PRIMARY_STORAGE_PREFIX } from '@/features/repositories/constants/repository-path'

export const getFolderPath = (rootPath) => (
    rootPath.startsWith(PRIMARY_STORAGE_PREFIX) ? rootPath.slice(PRIMARY_STORAGE_PREFIX.length) : rootPath
)
