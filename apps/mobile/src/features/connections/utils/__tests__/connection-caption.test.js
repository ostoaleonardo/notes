import { describeEntity } from '../connection-caption'

const t = (key, options) => (options ? `${key}:${options.count}` : key)

describe('describe entity', () => {
    test('shows the text caption as it comes', () => {
        const entity = { captionKind: 'text', caption: 'Projects/Deep' }

        expect(describeEntity(entity, t)).toBe('Projects/Deep')
    })

    test('counts the notes of a folder, tag or repository', () => {
        const entity = { captionKind: 'notes', count: 5 }

        expect(describeEntity(entity, t)).toBe('count.notes:5')
    })

    test('flags notes that do not exist yet', () => {
        expect(describeEntity({ captionKind: 'missing' }, t)).toBe('connections.not_found')
    })

    test('shows nothing for an unknown caption', () => {
        expect(describeEntity({}, t)).toBe('')
    })
})
