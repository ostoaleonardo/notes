import { loadExportImages } from '../export-images'

const findFiles = async (notePath, names) => names.map((name) => `${notePath}:${name}`)
const localizeImages = async (notePath, text) => ({ text: `${notePath} ${text}`, uris: [notePath] })
const resolveUrl = async (uri) => `data:${uri}`

describe('images of an export', () => {
    test('are found from the note that contains them', async () => {
        const notes = await loadExportImages({
            notes: [
                { path: 'a/Host.md', text: '![x](pic.png)' },
                { path: 'b/Child.md', text: '![[pic.png|40]]' }
            ],
            findFiles,
            localizeImages,
            resolveUrl
        })

        expect(notes.get('a/Host.md')).toMatchObject({
            text: 'a/Host.md ![x](pic.png)',
            uris: ['a/Host.md']
        })
        expect(notes.get('b/Child.md').images.get('pic.png')).toBe('data:b/Child.md:pic.png')
    })
})
