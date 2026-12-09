import { repositoryEngine } from '@/shared/utils/repository-engine'

import { LEADING_HASH_PATTERN } from '@/shared/constants/markdown-patterns'
import { REGEX_FLAGS, SEARCH_NODE_TYPES } from '@/shared/constants/search-query'

const defineRegexes = (node) => {
    let compiled = null

    Object.defineProperty(node, 'regexes', {
        get: () => {
            compiled ??= {
                insensitive: new RegExp(node.pattern, REGEX_FLAGS.INSENSITIVE),
                sensitive: new RegExp(node.pattern, REGEX_FLAGS.SENSITIVE)
            }

            return compiled
        }
    })
}

const hydrate = (node) => {
    if (node.type === SEARCH_NODE_TYPES.TEXT) node.lower = node.value.toLowerCase()
    if (node.type === SEARCH_NODE_TYPES.REGEX) defineRegexes(node)

    node.children?.forEach(hydrate)
    if (node.child) hydrate(node.child)
    if (node.argument) hydrate(node.argument)
    if (node.expression) hydrate(node.expression)

    return node
}

export const parseSearchQuery = (query) => hydrate(JSON.parse(repositoryEngine.parseSearchQuery(query)))

export const isEmptySearch = (ast) => ast.children.length === 0

export const getTagValue = (node) => node.value.toLowerCase().replace(LEADING_HASH_PATTERN, '')
