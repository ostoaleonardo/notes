import { createUnlistedNoteFinder } from '../find-unlisted-note'

jest.mock('@notes/repository-engine', () => ({
    __esModule: true,
    default: {}
}))

const repository = { id: 'root' }
const added = { path: 'trips/Day.md' }

const buildFinder = (listed) => {
    const calls = []
    const find = createUnlistedNoteFinder({
        syncFolder: async (folder) => calls.push(['sync', folder.path]),
        list: async (_repository, folderPaths) => {
            calls.push(['list', ...folderPaths])

            return listed
        }
    })

    return { calls, find }
}

describe('a note missing from the list', () => {
    test('is found after indexing only its folder', async () => {
        const { calls, find } = buildFinder([added])

        await expect(find(repository, added.path)).resolves.toBe(added)
        expect(calls).toEqual([
            ['sync', 'trips'],
            ['list', 'trips']
        ])
    })

    test('stays missing when the folder does not hold it', async () => {
        const { find } = buildFinder([])

        await expect(find(repository, added.path)).resolves.toBeUndefined()
    })
})
