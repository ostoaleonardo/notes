import { getRelativeImagePath } from '../relative-image'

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
