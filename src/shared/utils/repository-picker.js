import { Directory } from 'expo-file-system'

import { repositoryEngine } from '@/shared/utils/repository-engine'

export const pickRepositoryDirectory = async () => {
    const directory = await Directory.pickDirectoryAsync()
    const rootPath = repositoryEngine.pathFromTreeUri(directory.uri)

    if (!rootPath) throw new Error(`unsupported location: ${directory.uri}`)

    return { rootPath, name: directory.name }
}
