import { PATH_SEPARATOR, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'
import { TEMPLATE_TAB_PREFIX } from '@/shared/constants/tabs'

const TEMPLATES_PREFIX = `${TEMPLATES_FOLDER_NAME}${PATH_SEPARATOR}`

export const noteIdToPath = (id) => (
    id.startsWith(TEMPLATE_TAB_PREFIX)
        ? `${TEMPLATES_PREFIX}${id.slice(TEMPLATE_TAB_PREFIX.length)}`
        : id
)

export const notePathToId = (path) => (
    path.startsWith(TEMPLATES_PREFIX)
        ? `${TEMPLATE_TAB_PREFIX}${path.slice(TEMPLATES_PREFIX.length)}`
        : path
)
