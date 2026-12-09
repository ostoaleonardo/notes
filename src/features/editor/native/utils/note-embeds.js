import { extractEmbedSource } from './embed-source'
import { linkIndex } from '@/shared/utils/link-index'
import { bodyOf } from '@/shared/utils/note-body-of'

export const loadEmbedNotes = async (
    targets,
    { notes, repositoryId, selfPath, loadBodies = async () => undefined }
) => {
    const links = await linkIndex.resolveLinks(targets, notes, repositoryId, selfPath)
    const resolved = targets.map((request) => ({ request, ...links.get(request) }))
    const embedded = resolved.filter(({ note }) => note && note.path !== selfPath)
    const bodies = await loadBodies(embedded.map(({ note }) => note))

    return Object.fromEntries(resolved.map(({ request, note, anchor }) => {
        if (!note || note.path === selfPath) return [request, null]

        const text = extractEmbedSource(bodyOf(note, bodies), anchor)

        return [request, text === null ? null : { path: note.path, title: note.title || '', anchor, text }]
    }))
}
