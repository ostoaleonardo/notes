import { findHtmlImagePaths, getRelativeImagePath, resolveHtmlImages } from '../relative-image'

describe('relative image url', () => {
    test('gives the decoded path of an image inside the repository', () => {
        expect(getRelativeImagePath('files/my%20photo.png')).toBe('files/my photo.png')
    })

    test('leaves urls with a scheme and other files alone', () => {
        expect(getRelativeImagePath('https://a.dev/b.png')).toBeNull()
        expect(getRelativeImagePath('file:///b.png')).toBeNull()
        expect(getRelativeImagePath('note.md')).toBeNull()
    })
})

describe('images written as HTML', () => {
    const html = '<p><img alt="a" src="images/a%20b.png" width="40"><img src="https://x.dev/c.png"></p>'

    test('ask only for the files of the repository', () => {
        expect(findHtmlImagePaths(html)).toEqual(['images/a b.png'])
    })

    test('point at the resolved file and keep their attributes', () => {
        const resolved = resolveHtmlImages(html, new Map([['images/a b.png', 'file:///v/a.png']]))

        expect(resolved).toContain('<img alt="a" src="file:///v/a.png" width="40">')
        expect(resolved).toContain('src="https://x.dev/c.png"')
    })

    test('show a missing file in place of a broken image', () => {
        expect(resolveHtmlImages(html, new Map([['images/a b.png', null]]))).toContain('images/a b.png</')
    })
})
