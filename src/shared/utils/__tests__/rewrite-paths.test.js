import {
    rewriteDailyNote,
    rewriteDrawer,
    rewritePath,
    rewritePinnedItems,
    rewriteRecents,
    rewriteRepositoryPaths
} from '../rewrite-paths'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'

describe('rewrite path', () => {
    test('replaces a path that equals the old one', () => {
        expect(rewritePath('Work', 'Work', 'Job')).toBe('Job')
    })

    test('replaces the prefix of a path inside the old one', () => {
        expect(rewritePath('Work/Sub/a.md', 'Work', 'Job')).toBe('Job/Sub/a.md')
    })

    test('keeps a path that only shares the name prefix', () => {
        expect(rewritePath('Workshop/a.md', 'Work', 'Job')).toBe('Workshop/a.md')
    })

    test('keeps every path when the old one is empty', () => {
        expect(rewritePath('a.md', '', 'Job')).toBe('a.md')
    })

    test('renames a single note', () => {
        expect(rewritePath('Work/a.md', 'Work/a.md', 'Work/b.md')).toBe('Work/b.md')
    })
})

describe('rewrite pinned items', () => {
    const items = [
        { type: 'file', path: 'Work/a.md', ctime: 1 },
        { type: 'file', path: 'Other/b.md', ctime: 2 },
        { type: 'group' }
    ]

    test('rewrites the path and keeps the rest of the item', () => {
        expect(rewritePinnedItems(items, 'Work', 'Job')).toEqual([
            { type: 'file', path: 'Job/a.md', ctime: 1 },
            { type: 'file', path: 'Other/b.md', ctime: 2 },
            { type: 'group' }
        ])
    })

    test('returns the same array when nothing matches', () => {
        expect(rewritePinnedItems(items, 'Gone', 'Job')).toBe(items)
    })
})

describe('rewrite recents', () => {
    const state = { active: 'Work/a.md', recents: ['Work/a.md', 'b.md'], rest: {} }

    test('rewrites the active note and the recents', () => {
        expect(rewriteRecents(state, 'Work', 'Job')).toEqual({
            active: 'Job/a.md',
            recents: ['Job/a.md', 'b.md'],
            rest: {}
        })
    })

    test('drops the duplicate created when a note is renamed onto another recent', () => {
        const next = rewriteRecents({ active: '', recents: ['a.md', 'b.md'], rest: {} }, 'a.md', 'b.md')

        expect(next.recents).toEqual(['b.md'])
    })

    test('returns the same state when nothing matches', () => {
        expect(rewriteRecents(state, 'Gone', 'Job')).toBe(state)
    })
})

describe('rewrite drawer', () => {
    test('rewrites the collapsed folders', () => {
        const state = { collapsed: ['templates/Work'], sort: 'x' }

        expect(rewriteDrawer(state, 'templates/Work', 'templates/Job')).toEqual({
            collapsed: ['templates/Job'],
            sort: 'x'
        })
    })

    test('returns the same state when nothing matches', () => {
        const state = { collapsed: ['templates/Work'] }

        expect(rewriteDrawer(state, 'Gone', 'Job')).toBe(state)
    })
})

describe('rewrite daily note', () => {
    test('rewrites the folder of the daily notes', () => {
        const state = { folderPath: 'Journal/2026', template: 'daily.md' }

        expect(rewriteDailyNote(state, 'Journal', 'Diary')).toEqual({
            folderPath: 'Diary/2026',
            template: 'daily.md'
        })
    })

    test('returns the same state when nothing matches', () => {
        const state = { folderPath: '', template: '' }

        expect(rewriteDailyNote(state, 'Journal', 'Diary')).toBe(state)
    })
})

describe('rewrite repository paths', () => {
    const values = {
        [SETTING_KEYS.NEW_FILE_FOLDER_PATH]: 'Inbox',
        [SETTING_KEYS.ATTACHMENT_FOLDER_PATH]: 'files'
    }

    test('returns only the settings that changed', () => {
        expect(rewriteRepositoryPaths(values, 'Inbox', 'Capture')).toEqual({
            [SETTING_KEYS.NEW_FILE_FOLDER_PATH]: 'Capture'
        })
    })

    test('returns nothing when no setting points to the path', () => {
        expect(rewriteRepositoryPaths(values, 'Gone', 'Job')).toEqual({})
    })
})
