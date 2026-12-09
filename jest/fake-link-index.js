const { createLinkIndex } = jest.requireActual('@/shared/utils/link-index')
const { findBacklinkPaths } = require('./core-links')
const { getAliases } = require('@/shared/utils/wiki-links')
const { bodyOf } = require('@/shared/utils/note-body-of')
const { noteBodies } = require('@/shared/utils/note-body')

const folderOf = (path) => path.split('/').slice(0, -1).join('/')

module.exports = {
    linkIndex: createLinkIndex({
        coverage: { isCovered: () => false },
        mentionCandidates: async () => null,
        findBacklinkPaths: async (repositoryId, overlay, targetPath) => findBacklinkPaths(
            overlay.map((note) => note.title || ''),
            overlay.map(getAliases),
            overlay.map((note) => note.path),
            Object.fromEntries(overlay.map((note) => [note.path, folderOf(note.path)])),
            targetPath,
            overlay.map((note) => note.path),
            overlay.map((note) => bodyOf(note))
        ),
        loadBodies: noteBodies.load
    })
}
