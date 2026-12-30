import { PATH_SEPARATOR, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'
import { TEMPLATE_FOLDER_KEY_PREFIX } from '@/shared/constants/template-paths'

const TEMPLATES_PREFIX = `${TEMPLATES_FOLDER_NAME}${PATH_SEPARATOR}`

export const collapsedKeysFromPaths = (paths) => new Set(
    paths
        .filter((path) => path.startsWith(TEMPLATES_PREFIX))
        .map((path) => TEMPLATE_FOLDER_KEY_PREFIX + path.slice(TEMPLATES_PREFIX.length))
)

export const collapsedPathsFromKeys = (keys) => [...keys]
    .filter((key) => key.startsWith(TEMPLATE_FOLDER_KEY_PREFIX))
    .map((key) => TEMPLATES_PREFIX + key.slice(TEMPLATE_FOLDER_KEY_PREFIX.length))
