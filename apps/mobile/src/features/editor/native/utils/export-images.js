import { extractEmbedImageNames } from './embeds'

const loadNoteImages = async ({ path, text }, findFiles, localizeImages, resolveUrl) => {
    const names = extractEmbedImageNames(text)
    const uris = await findFiles(path, names)
    const localized = await localizeImages(path, text)

    const images = await Promise.all(names.map(async (name, index) => (
        [name, uris[index] ? await resolveUrl(uris[index]) : undefined]
    )))

    return { path, text: localized.text, uris: localized.uris, images: new Map(images) }
}

export const loadExportImages = async ({ notes, findFiles, localizeImages, resolveUrl }) => new Map(
    (await Promise.all(
        notes.map((note) => loadNoteImages(note, findFiles, localizeImages, resolveUrl))
    )).map((loaded) => [loaded.path, loaded])
)
