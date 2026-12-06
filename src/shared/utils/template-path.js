import { TEMPLATE_FOLDER_KEY_PREFIX, TEMPLATE_PATH_SEPARATOR } from '@/shared/constants/template-paths'
import { PATH_SEPARATOR, TEMPLATES_FOLDER_NAME } from '@/shared/constants/file-storage'
import { DRAWER_ITEM_TYPES } from '@/shared/constants/drawer-views'

const TEMPLATES_PREFIX = `${TEMPLATES_FOLDER_NAME}${PATH_SEPARATOR}`

export const toTemplatePath = (filename) => TEMPLATES_PREFIX + filename

export const isTemplatePath = (path) => path.startsWith(TEMPLATES_PREFIX)

export const templateFilenameOf = (path) => path.slice(TEMPLATES_PREFIX.length)

export const joinTemplatePath = (dir, name) => (dir ? dir + TEMPLATE_PATH_SEPARATOR + name : name)

export const splitTemplatePath = (path) => {
    const index = path.lastIndexOf(TEMPLATE_PATH_SEPARATOR)

    return index < 0
        ? { dir: '', base: path }
        : { dir: path.slice(0, index), base: path.slice(index + 1) }
}

const byName = (a, b) => a.localeCompare(b)

export const flattenTemplateTree = (templates, folders, collapsedFolders, dir = '', depth = 0) => {
    const own = templates
        .filter((template) => template.folder === dir)
        .sort((a, b) => byName(a.name, b.name))
        .map((template) => ({ type: DRAWER_ITEM_TYPES.TEMPLATE, id: toTemplatePath(template.filename), template, depth }))

    const subfolders = folders
        .filter((path) => splitTemplatePath(path).dir === dir)
        .sort(byName)
        .flatMap((path) => {
            const isCollapsed = collapsedFolders.has(TEMPLATE_FOLDER_KEY_PREFIX + path)
            const row = {
                type: DRAWER_ITEM_TYPES.FOLDER,
                id: TEMPLATE_FOLDER_KEY_PREFIX + path,
                path,
                name: splitTemplatePath(path).base,
                depth,
                isCollapsed
            }

            return isCollapsed
                ? [row]
                : [row, ...flattenTemplateTree(templates, folders, collapsedFolders, path, depth + 1)]
        })

    return [...own, ...subfolders]
}

export const templatesFolderOf = (dir) => (
    dir ? joinTemplatePath(TEMPLATES_FOLDER_NAME, dir) : TEMPLATES_FOLDER_NAME
)

export const templateFolderPath = (filename) => templatesFolderOf(splitTemplatePath(filename).dir)
