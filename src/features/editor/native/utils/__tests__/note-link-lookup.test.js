import { resolveBlockTarget, resolveLinkDetails, resolveLinkTargets } from '../note-link-lookup'

jest.mock('@/shared/utils/link-index', () => require('../../../../../../jest/fake-link-index'))

const notes = [
    { path: 'r/Alpha.md', title: 'Alpha', properties: { aliases: ['Al'] }, note: '' },
    { path: 'r/Beta.md', title: 'Beta', note: '' }
]

const context = { notes, repositoryId: 'r' }

describe('resolve link targets', () => {
    test('marks each target as resolved or missing', async () => {
        expect(await resolveLinkTargets(['Alpha', 'Nope'], context)).toEqual({
            Alpha: true,
            Nope: false
        })
    })

    test('resolves aliases', async () => {
        expect(await resolveLinkTargets(['Al'], context)).toEqual({ Al: true })
    })
})

describe('resolve link details', () => {
    test('returns the path, target and anchor of each link', async () => {
        const details = await resolveLinkDetails(['Alpha#Part', 'Nope'], context)

        expect(details).toEqual({
            'Alpha#Part': { path: 'r/Alpha.md', target: 'Alpha', anchor: 'Part' },
            Nope: { path: null, target: 'Nope', anchor: '' }
        })
    })

    test('points a bare anchor at the note being edited', async () => {
        const details = await resolveLinkDetails(['#Goals'], { ...context, selfPath: 'r/Beta.md' })

        expect(details['#Goals']).toEqual({ path: 'r/Beta.md', target: '', anchor: 'Goals' })
    })
})

describe('resolve block target', () => {
    test('returns the path of the note a target points to', async () => {
        expect(await resolveBlockTarget('Al', context)).toBe('r/Alpha.md')
    })

    test('returns nothing for an unknown or empty target', async () => {
        expect(await resolveBlockTarget('Missing', context)).toBeNull()
        expect(await resolveBlockTarget('', context)).toBeNull()
    })
})
