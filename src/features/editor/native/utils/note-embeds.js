import { linkIndex } from '@/shared/utils/link-index'

const toEmbedNote = (source) => (
    source ? { path: source.path, title: source.title, anchor: source.anchor, text: source.text } : null
)

export const loadEmbedNotes = async (targets, { notes, repositoryId, selfPath }) => {
    const sources = await linkIndex.embedSources(targets, notes, repositoryId, selfPath)

    return Object.fromEntries(targets.map((target) => [target, toEmbedNote(sources.get(target))]))
}
