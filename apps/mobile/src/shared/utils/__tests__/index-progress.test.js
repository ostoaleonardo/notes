import { createIndexProgressTracker } from '../index-progress'

const setup = () => {
    let emit = () => {}
    const remove = jest.fn()
    const addListener = jest.fn((name, listener) => {
        emit = listener

        return { remove }
    })
    const onProgress = jest.fn()
    const stop = createIndexProgressTracker(addListener)('repo', onProgress)

    return { emit: (event) => emit(event), onProgress, remove, stop, addListener }
}

describe('index progress tracker', () => {
    test('listens to the native index progress event', () => {
        const { addListener } = setup()

        expect(addListener).toHaveBeenCalledWith('onIndexProgress', expect.any(Function))
    })

    test('reports the files done out of the files to read', () => {
        const { emit, onProgress } = setup()

        emit({ repositoryId: 'repo', folderPath: '', done: 5, total: 20 })

        expect(onProgress).toHaveBeenCalledWith(5, 20)
    })

    test('adds up the progress of every folder', () => {
        const { emit, onProgress } = setup()

        emit({ repositoryId: 'repo', folderPath: '', done: 10, total: 10 })
        emit({ repositoryId: 'repo', folderPath: 'Work', done: 3, total: 30 })

        expect(onProgress).toHaveBeenLastCalledWith(13, 40)
    })

    test('replaces the earlier progress of the same folder', () => {
        const { emit, onProgress } = setup()

        emit({ repositoryId: 'repo', folderPath: '', done: 0, total: 10 })
        emit({ repositoryId: 'repo', folderPath: '', done: 10, total: 10 })

        expect(onProgress).toHaveBeenLastCalledWith(10, 10)
    })

    test('ignores other repositories and folders with nothing to read', () => {
        const { emit, onProgress } = setup()

        emit({ repositoryId: 'other', folderPath: '', done: 1, total: 5 })
        emit({ repositoryId: 'repo', folderPath: '', done: 0, total: 0 })

        expect(onProgress).not.toHaveBeenCalled()
    })

    test('stops listening when asked', () => {
        const { stop, remove } = setup()

        stop()

        expect(remove).toHaveBeenCalled()
    })
})
