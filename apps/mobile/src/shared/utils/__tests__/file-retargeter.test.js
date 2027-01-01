import { createFileRetargeter } from '../file-retargeter'

const CHANGES = [
    { path: 'Plan.md', text: 'plan', modified: 1 },
    { path: 'trips/Map.md', text: 'map', modified: 2 }
]

const setup = ({ update = true, stamps = (files) => files.map(() => ({ updatedAt: 9 })) } = {}) => {
    const fileStorage = {
        planFileRetargets: jest.fn(async () => CHANGES),
        saveNoteFiles: jest.fn(async ({ files }) => stamps(files))
    }
    const confirm = jest.fn(async () => update)
    const reportFailure = jest.fn()
    const publish = jest.fn()

    return {
        fileStorage,
        confirm,
        reportFailure,
        publish,
        retargeter: createFileRetargeter({
            fileStorage,
            confirm,
            reportFailure,
            publish
        })
    }
}

describe('links to files after a move', () => {
    test('saves each note in its folder against the version that was read', async () => {
        const { retargeter, fileStorage } = setup()

        const saved = await retargeter.apply('repo', CHANGES)

        expect(fileStorage.saveNoteFiles).toHaveBeenLastCalledWith({
            repositoryId: 'repo',
            folderPath: 'trips',
            files: [{ filename: 'Map.md', content: 'map', expectedModified: 2 }]
        })
        expect(saved.get('Plan.md')).toEqual({ text: 'plan', updatedAt: 9 })
    })

    test('publishes the rewritten notes to the open list', async () => {
        const { retargeter, publish } = setup()

        const saved = await retargeter.apply('repo', CHANGES)

        expect(publish).toHaveBeenCalledWith(saved)
    })

    test('writes nothing when the update is declined', async () => {
        const { retargeter, fileStorage } = setup({ update: false })

        await retargeter.apply('repo', CHANGES)

        expect(fileStorage.saveNoteFiles).not.toHaveBeenCalled()
    })

    test('does not ask when no note would break', async () => {
        const { retargeter, confirm } = setup()

        await retargeter.apply('repo', [])

        expect(confirm).not.toHaveBeenCalled()
    })

    test('reports the notes that could not be saved', async () => {
        const { retargeter, reportFailure } = setup({ stamps: (files) => files.map(() => null) })

        await retargeter.apply('repo', CHANGES)

        expect(reportFailure).toHaveBeenCalledWith(['Plan.md', 'trips/Map.md'])
    })

    test('lets the move go on when the plan cannot be made', async () => {
        const { retargeter, fileStorage } = setup()
        fileStorage.planFileRetargets.mockRejectedValue(new Error('no index'))

        expect(await retargeter.plan('repo', 'a', 'b')).toEqual([])
    })
})
