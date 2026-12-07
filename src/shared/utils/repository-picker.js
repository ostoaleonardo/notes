import { Directory } from 'expo-file-system'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { PICKER_ERROR_CODES } from '@/shared/constants/picker-errors'

export const pickRepositoryDirectory = async () => {
    const directory = await Directory.pickDirectoryAsync()
    const rootPath = repositoryEngine.pathFromTreeUri(directory.uri)

    if (!rootPath) {
        throw Object.assign(new Error(`unsupported location: ${directory.uri}`), {
            code: PICKER_ERROR_CODES.UNSUPPORTED_LOCATION
        })
    }

    return { rootPath, name: directory.name }
}
