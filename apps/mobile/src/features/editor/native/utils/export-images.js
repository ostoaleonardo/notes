import { extractEmbedImageNames } from './embeds'

const loadNoteImages = async ({ path, text }, findFiles, resolveUrl) => {
    const names = extractEmbedImageNames(text)
    const uris = names.length ? await findFiles(path, names) : []

    const images = await Promise.all(names.map(async (name, index) => (
        [name, uris[index] ? await resolveUrl(uris[index]) : undefined]
    )))

    return [path, new Map(images)]
}

export const loadExportImages = async ({ notes, findFiles, resolveUrl }) => new Map(
    await Promise.all(notes.map((note) => loadNoteImages(note, findFiles, resolveUrl)))
)
