import { parseImageAlias } from '../image-size'

describe('image size in the alias', () => {
    test('reads a width, or a width and a height', () => {
        expect(parseImageAlias('120').size).toEqual({ width: '120' })
        expect(parseImageAlias('200x60').size).toEqual({ width: '200', height: '60' })
    })

    test('takes the last segment and keeps the caption before it', () => {
        expect(parseImageAlias('a caption| 80 ')).toEqual({
            label: 'a caption',
            size: { width: '80' }
        })
    })

    test('ignores a zero or a text that is not a size', () => {
        expect(parseImageAlias('0').size).toBeNull()
        expect(parseImageAlias('a caption')).toEqual({ label: 'a caption', size: null })
    })
})
