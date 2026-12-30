import { collapsedKeysFromPaths, collapsedPathsFromKeys } from '../drawer-state'

describe('collapsed folders', () => {
    test('maps template folder paths to folder keys', () => {
        expect(collapsedKeysFromPaths(['templates/a', 'templates/a/b'])).toEqual(
            new Set(['template-folder:a', 'template-folder:a/b'])
        )
    })

    test('ignores paths outside the templates folder', () => {
        expect(collapsedKeysFromPaths(['Work', 'a/b']).size).toBe(0)
    })

    test('maps folder keys back to repository paths', () => {
        expect(collapsedPathsFromKeys(new Set(['template-folder:a/b', 'other']))).toEqual([
            'templates/a/b'
        ])
    })
})
