import { repositoryEngine } from '@/shared/utils/repository-engine'

import { LEADING_HASH_PATTERN } from '@notes/shared/constants/markdown-patterns'

export const parseSearchQuery = (query) => JSON.parse(repositoryEngine.parseSearchQuery(query))

export const isEmptySearch = (ast) => ast.children.length === 0

export const getTagValue = (node) => node.value.toLowerCase().replace(LEADING_HASH_PATTERN, '')
