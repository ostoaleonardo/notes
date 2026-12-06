import { PATH_SEPARATOR } from '@/shared/constants/file-storage'

export const pathName = (path) => path.slice(path.lastIndexOf(PATH_SEPARATOR) + 1)

export const childPath = (parent, name) => `${parent}${PATH_SEPARATOR}${name}`

export const parentPath = (path, roots) => (
    roots.includes(path) ? null : path.slice(0, path.lastIndexOf(PATH_SEPARATOR))
)
