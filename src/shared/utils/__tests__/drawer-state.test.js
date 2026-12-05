import {
    collapsedKeysFromPaths,
    collapsedPathsFromKeys,
    isSameDrawer,
    parseDrawer,
    serializeDrawer
} from '../drawer-state'

import { DRAWER_VIEWS } from '@/shared/constants/drawer-views'
import { DEFAULT_NOTE_SORT, NOTE_SORTS } from '@/shared/constants/note-sort'
import { DEFAULT_TAG_SORT, TAG_SORTS } from '@/shared/constants/tags'

describe('parse drawer', () => {
    test('uses defaults for invalid data', () => {
        expect(parseDrawer(null)).toEqual({
            sort: DEFAULT_NOTE_SORT,
            tagSort: DEFAULT_TAG_SORT,
            view: DRAWER_VIEWS.NOTES,
            collapsed: [],
            rest: {}
        })
    })

    test('keeps valid sort and view', () => {
        const state = parseDrawer({
            sort: NOTE_SORTS.MODIFIED_DESC,
            view: DRAWER_VIEWS.TAGS
        })

        expect(state.sort).toBe(NOTE_SORTS.MODIFIED_DESC)
        expect(state.view).toBe(DRAWER_VIEWS.TAGS)
    })

    test('falls back when sort or view is unknown', () => {
        const state = parseDrawer({ sort: 'invalid', view: 'invalid' })

        expect(state.sort).toBe(DEFAULT_NOTE_SORT)
        expect(state.view).toBe(DRAWER_VIEWS.NOTES)
    })

    test('keeps a valid tag sort and falls back when it is unknown', () => {
        expect(parseDrawer({ tagSort: TAG_SORTS.COUNT_DESC }).tagSort).toBe(TAG_SORTS.COUNT_DESC)
        expect(parseDrawer({ tagSort: 'invalid' }).tagSort).toBe(DEFAULT_TAG_SORT)
    })

    test('keeps only string collapsed paths', () => {
        expect(parseDrawer({ collapsed: ['templates/a', 1, null] }).collapsed).toEqual([
            'templates/a'
        ])
    })

    test('preserves unknown fields when serializing', () => {
        const state = parseDrawer({ extra: 1 })

        expect(serializeDrawer(state)).toEqual({
            extra: 1,
            sort: DEFAULT_NOTE_SORT,
            view: DRAWER_VIEWS.NOTES,
            collapsed: [],
            tagSort: DEFAULT_TAG_SORT
        })
    })
})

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

describe('compare drawer states', () => {
    const state = parseDrawer({ collapsed: ['templates/a'] })

    test('treats equal states as the same', () => {
        expect(isSameDrawer(state, { ...state })).toBe(true)
    })

    test('detects a different sort, view or collapsed list', () => {
        expect(isSameDrawer(state, { ...state, sort: NOTE_SORTS.CREATED_ASC })).toBe(false)
        expect(isSameDrawer(state, { ...state, view: DRAWER_VIEWS.FILES })).toBe(false)
        expect(isSameDrawer(state, { ...state, collapsed: [] })).toBe(false)
    })
})
