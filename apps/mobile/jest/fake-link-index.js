const { createLinkIndex } = jest.requireActual('@/shared/utils/link-index')
const { findBacklinkPaths } = require('./core-links')
const { findUnlinkedMentions, linkMentions } = require('./core-mentions')
const { getAliases, resolveWikiLink } = require('@notes/shared/utils/wiki-links')
const { bodyOf } = require('@notes/shared/utils/note-body-of')
const { collectSources, loadSources } = require('./core-embeds')

const folderOf = (path) => path.split('/').slice(0, -1).join('/')

const backlinkPaths = (overlay, targetPath) => findBacklinkPaths(
    overlay.map((note) => note.title || ''),
    overlay.map(getAliases),
    overlay.map((note) => note.path),
    Object.fromEntries(overlay.map((note) => [note.path, folderOf(note.path)])),
    targetPath,
    overlay.map((note) => note.path),
    overlay.map((note) => bodyOf(note))
)

module.exports = {
    linkIndex: createLinkIndex({
        coverage: { isCovered: () => false },
        findBacklinkPaths: async (repositoryId, overlay, targetPath) => backlinkPaths(overlay, targetPath),
        findMentionPaths: async (repositoryId, overlay, targetPath) => {
            const target = overlay.find((note) => note.path === targetPath)
            const linked = new Set(backlinkPaths(overlay, targetPath))

            return findUnlinkedMentions(target, overlay, { linked }).map((note) => note.path)
        },
        resolveLinkTexts: async (repositoryId, overlay, selfPath, texts) => {
            const folders = new Map(overlay.map((note) => [note.path, folderOf(note.path)]))

            return texts.map((text) => {
                const { note, target, anchor } = resolveWikiLink(text, overlay, folders, selfPath)

                return { path: note ? note.path : null, target, anchor }
            })
        },
        loadEmbedSources: async (repositoryId, overlay, selfPath, texts) => {
            const sources = loadSources(overlay, selfPath, texts, 1)

            return texts.map((text) => sources.get(text) ?? null)
        },
        collectEmbedSources: async (repositoryId, overlay, selfPath, text) => [
            ...collectSources(text, overlay, selfPath).values()
        ],
        linkMentions: async (text, target) => linkMentions(text, target),
        planHeadings: async () => ({ renames: [], rewritten: null }),
        renameHeadingBodies: async (repositoryId, overlay, targetPath, renames, bodies) => {
            const title = overlay.find((note) => note.path === targetPath)?.title

            return bodies.map((body) => renames.reduce(
                (text, { from, to }) => text.replace(`[[${title}#${from}]]`, `[[${title}#${to}]]`),
                body
            ))
        },
        listOutgoing: async () => []
    })
}
