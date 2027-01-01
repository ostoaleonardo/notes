import { loadExportImages } from '../export-images'

const findFiles = async (notePath, names) => names.map((name) => `${notePath}:${name}`)
const resolveUrl = async (uri) => `data:${uri}`

describe('images of an export', () => {
    test('are found from the note that contains them', async () => {
        const images = await loadExportImages({
            notes: [
                { path: 'a/Host.md', text: '![x](pic.png)' },
                { path: 'b/Child.md', text: '![[pic.png|40]]' }
            ],
            findFiles,
            resolveUrl
        })

        expect(images.get('a/Host.md').get('pic.png')).toBe('data:a/Host.md:pic.png')
        expect(images.get('b/Child.md').get('pic.png')).toBe('data:b/Child.md:pic.png')
    })
})
