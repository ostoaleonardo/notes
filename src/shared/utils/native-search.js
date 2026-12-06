import { repositoryEngine } from '@/shared/utils/repository-engine'

import { indexCoverage } from '@/shared/utils/index-coverage'
import { folderPathOf } from '@/shared/utils/folder-ids'
import { locateFolder } from '@/shared/utils/repository-roots'
import { joinPath } from '@/shared/utils/note-path'

import { SEARCH_NODE_TYPES } from '@/shared/constants/search-query'
import { SEARCH_NATIVE_STEP_SIZE } from '@/shared/constants/search-index'

const nodeOrNull = (node) => (node ? toNativeNode(node) : null)

export const toNativeNode = (node) => {
    switch (node.type) {
        case SEARCH_NODE_TYPES.AND:
        case SEARCH_NODE_TYPES.OR:
            return { type: node.type, children: node.children.map(toNativeNode) }
        case SEARCH_NODE_TYPES.NOT:
            return { type: node.type, child: toNativeNode(node.child) }
        case SEARCH_NODE_TYPES.TEXT:
            return { type: node.type, value: node.value, phrase: !!node.phrase }
        case SEARCH_NODE_TYPES.REGEX:
            return { type: node.type, pattern: node.pattern }
        case SEARCH_NODE_TYPES.FILTER:
            return { type: node.type, name: node.name, argument: nodeOrNull(node.argument) }
        case SEARCH_NODE_TYPES.PROPERTY:
            return { type: node.type, key: node.key, expression: nodeOrNull(node.expression) }
        case SEARCH_NODE_TYPES.COMPARE:
            return { type: node.type, operator: node.operator, value: node.value }
        default:
            return { type: SEARCH_NODE_TYPES.NULL }
    }
}

const toUnindexed = (note) => ({
    folderPath: folderPathOf(note.folderId),
    filename: note.filename,
    title: note.title,
    modified: note.updatedAt,
    tags: note.tags ?? [],
    properties: note.properties ?? {}
})

const collectFolderPaths = (notes) => [...new Set(notes.map((note) => folderPathOf(note.folderId)))]

export const createNativeCursor = ({ fs, id, notesByPath, size, isCancelled }) => {
    let exhausted = false
    let progress = { scanned: 0, total: 0 }
    const buffer = []

    const next = async (target, onProgress) => {
        const found = []

        const take = () => {
            const part = buffer.splice(0, target - found.length)

            found.push(...part)
            onProgress?.(part, progress)
        }

        if (buffer.length) take()

        while (!exhausted && found.length < target) {
            if (isCancelled()) return null

            const step = await fs.searchStep(id, size)
            if (isCancelled()) return null

            exhausted = step.done
            progress = { scanned: step.scanned ?? 0, total: step.total ?? 0 }

            step.filenames.forEach((filename, index) => {
                const note = notesByPath.get(joinPath(step.folderPaths[index], filename))
                if (note) buffer.push(note)
            })

            take()
        }

        return { found, done: exhausted && buffer.length === 0, progress }
    }

    return { next, close: () => fs.searchClose(id) }
}

export const createNativeSearch = (fs, {
    size = SEARCH_NATIVE_STEP_SIZE,
    isIndexed = () => true
} = {}) => ({
    warm: async (notes) => {
        if (typeof fs.searchWarm !== 'function') return

        if (!notes.length) return

        const { repositoryId, rootUri } = locateFolder(notes[0].folderId)

        const folderPaths = [...new Set(notes.map((note) => folderPathOf(note.folderId)))]

        await fs.searchWarm(repositoryId, rootUri, folderPaths)
    },

    open: async ({ ast, notes, pinned, matchCase, sort, isCancelled }) => {
        if (typeof fs.searchOpen !== 'function' || !notes.length) return null

        const { repositoryId, rootUri } = locateFolder(notes[0].folderId)

        const id = await fs.searchOpen(repositoryId, rootUri, JSON.stringify({
            query: toNativeNode(ast),
            sort,
            folderPaths: collectFolderPaths(notes),
            pinned: [...pinned],
            matchCase: !!matchCase,
            unindexed: notes.filter((note) => !isIndexed(note)).map(toUnindexed)
        }))

        if (id == null) return null

        return createNativeCursor({
            fs,
            id,
            notesByPath: new Map(notes.map((note) => [note.path, note])),
            size,
            isCancelled
        })
    }
})

export const nativeSearch = createNativeSearch(repositoryEngine, { isIndexed: indexCoverage.isCovered })
