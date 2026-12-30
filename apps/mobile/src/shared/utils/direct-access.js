import { PermissionsAndroid, Platform } from 'react-native'

import { repositoryEngine } from '@/shared/utils/repository-engine'

import { ALL_FILES_ACCESS_MIN_API } from '@/shared/constants/direct-access'

export const hasDirectAccess = () => repositoryEngine.hasDirectAccess()

export const requestDirectAccess = async () => {
    if (Platform.Version >= ALL_FILES_ACCESS_MIN_API) return repositoryEngine.requestDirectAccess()

    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE)
}
