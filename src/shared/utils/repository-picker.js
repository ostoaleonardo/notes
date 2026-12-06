import { requestFolder } from '@/shared/utils/folder-picker'
import { pathName } from '@/shared/utils/folder-picker-path'

import { PICKER_ERROR_CODES } from '@/shared/constants/picker-errors'

export const pickRepositoryDirectory = async () => {
    const rootPath = await requestFolder()

    if (!rootPath) throw Object.assign(new Error('cancelled'), { code: PICKER_ERROR_CODES.CANCELLED })

    return { rootPath, name: pathName(rootPath) }
}
