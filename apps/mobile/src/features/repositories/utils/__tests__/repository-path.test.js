import { getFolderPath } from '../repository-path'

describe('repository path', () => {
    test('drops the primary storage prefix', () => {
        expect(getFolderPath('/storage/emulated/0/Documents/Notes')).toBe('Documents/Notes')
    })

    test('keeps the full path on other volumes', () => {
        expect(getFolderPath('/storage/1234-ABCD/Notes')).toBe('/storage/1234-ABCD/Notes')
    })
})
