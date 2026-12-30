import { getEditorNavigation, getEditorPath } from '../editor-path'

import { ROUTES } from '@/shared/constants/routes'

describe('get editor path', () => {
    test('builds a note editor path for a note path', () => {
        expect(getEditorPath('note-1.md')).toBe(ROUTES.EDIT_NOTE + 'note-1.md')
    })

    test('encodes a note path so it survives as a single URL segment', () => {
        const path = getEditorPath('Folder/My Note.md')

        expect(path).toBe(ROUTES.EDIT_NOTE + encodeURIComponent('Folder/My Note.md'))
        expect(path).not.toContain('/My Note.md')
    })

    test('adds the anchor as a query param', () => {
        expect(getEditorPath('note-1.md', 'abc-1')).toBe(`${ROUTES.EDIT_NOTE}note-1.md?anchor=abc-1`)
    })

    test('builds a template editor path for a path under the templates folder', () => {
        const path = getEditorPath('templates/Weekly.md')

        expect(path).toBe(ROUTES.EDIT_TEMPLATE + encodeURIComponent('Weekly.md'))
    })

    test('encodes special characters in the template filename', () => {
        const path = getEditorPath('templates/My Template.md')

        expect(path).toBe(ROUTES.EDIT_TEMPLATE + encodeURIComponent('My Template.md'))
    })
})

describe('get editor navigation', () => {
    test('replaces when a note is already open', () => {
        expect(getEditorNavigation('note-1', 'note-2')).toEqual(
            { path: ROUTES.EDIT_NOTE + 'note-1', replace: true }
        )
    })

    test('pushes when no note is open yet', () => {
        expect(getEditorNavigation('note-1', '')).toEqual(
            { path: ROUTES.EDIT_NOTE + 'note-1', replace: false }
        )
    })
})
