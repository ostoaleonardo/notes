import { extractEmbedImageNames } from './embeds'

const loadNoteImages = async ({ path, text }, loadMediaFinder, resolveUrl) => {
    const names = extractEmbedImageNames(text)
    const findUri = names.length ? await loadMediaFinder(path) : null

    const images = await Promise.all(names.map(async (name) => {
        const uri = findUri(name)

        return [name, uri ? await resolveUrl(uri) : undefined]
    }))

    return [path, new Map(images)]
}

export const loadExportImages = async ({ notes, loadMediaFinder, resolveUrl }) => new Map(
    await Promise.all(notes.map((note) => loadNoteImages(note, loadMediaFinder, resolveUrl)))
)
