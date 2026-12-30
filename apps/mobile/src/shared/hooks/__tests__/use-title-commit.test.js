import { act, renderHook } from '@testing-library/react-native'

import { useTitleCommit } from '../use-title-commit'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'
import { DUPLICATE_TITLE_ERROR } from '@/shared/constants/note-errors'

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key) => key })
}))

jest.mock('@/ui/snackbar/snackbar-host', () => ({
    showSnackbar: jest.fn()
}))

const buildOptions = (overrides = {}) => ({
    title: ' New ',
    content: 'body',
    titleRef: { current: 'Old' },
    setTitle: jest.fn(),
    setContent: jest.fn(),
    buildPayload: jest.fn((title, content = 'body') => ({ title, content })),
    runExclusive: jest.fn((task) => task()),
    save: jest.fn(async (payload) => ({ content: payload.content, path: 'p' })),
    applySaved: jest.fn(),
    ...overrides
})

const renderCommitHook = async (options) => {
    let rendered

    await act(async () => {
        rendered = renderHook(() => useTitleCommit(options))
    })

    return rendered
}

beforeEach(() => {
    jest.clearAllMocks()
})

describe('title blur', () => {
    test('saves the trimmed title', async () => {
        const options = buildOptions()
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(options.save).toHaveBeenCalledWith(
            { title: 'New', content: 'body' },
            'Old'
        )
        expect(options.titleRef.current).toBe('New')
    })

    test('hands the trimmed title to the check that runs before saving', async () => {
        const beforeTitleBlur = jest.fn()
        const options = buildOptions({ beforeTitleBlur })
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(beforeTitleBlur).toHaveBeenCalledWith('New')
        expect(options.save).toHaveBeenCalled()
    })

    test('does nothing when the title did not change', async () => {
        const options = buildOptions({ titleRef: { current: 'New' } })
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(options.runExclusive).not.toHaveBeenCalled()
    })

    test('does nothing while commits are disabled', async () => {
        const options = buildOptions({ canCommit: () => false })
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(options.runExclusive).not.toHaveBeenCalled()
    })
})

describe('commit result', () => {
    test('reports the rewritten note body and updates the editor', async () => {
        const onSaved = jest.fn()
        const options = buildOptions({
            onSaved,
            save: jest.fn(async () => ({
                content: 'rewritten',
                path: 'p'
            }))
        })
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(options.applySaved).toHaveBeenCalledWith({ path: 'p' })
        expect(onSaved).toHaveBeenCalledWith('rewritten')
        expect(options.setContent).toHaveBeenCalledWith('rewritten')
    })

    test('reverts the title and warns when it is a duplicate', async () => {
        const error = Object.assign(new Error('duplicate'), { code: DUPLICATE_TITLE_ERROR })
        const options = buildOptions({ save: jest.fn(async () => { throw error }) })
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(options.setTitle).toHaveBeenCalledWith('Old')
        expect(options.titleRef.current).toBe('Old')
        expect(showSnackbar).toHaveBeenCalledWith('notes.title_duplicated')
    })

    test('warns with the message of the document when the title is a duplicate', async () => {
        const error = Object.assign(new Error('duplicate'), { code: DUPLICATE_TITLE_ERROR })
        const options = buildOptions({
            duplicateMessage: 'templates.title_duplicated',
            save: jest.fn(async () => { throw error })
        })
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(showSnackbar).toHaveBeenCalledWith('templates.title_duplicated')
    })

    test('flags the busy ref only while saving', async () => {
        const busyRef = { current: false }
        let seenDuringSave
        const options = buildOptions({
            busyRef,
            save: jest.fn(async (payload) => {
                seenDuringSave = busyRef.current
                return { content: payload.content }
            })
        })
        const { result } = await renderCommitHook(options)

        await act(async () => result.current.onTitleBlur())

        expect(seenDuringSave).toBe(true)
        expect(busyRef.current).toBe(false)
    })
})

describe('restore version', () => {
    test('puts the version into the editor and commits its title', async () => {
        const options = buildOptions()
        const { result } = await renderCommitHook(options)

        await act(async () =>
            result.current.onRestoreVersion({ title: ' Restored ', content: 'old body' })
        )

        expect(options.setTitle).toHaveBeenCalledWith(' Restored ')
        expect(options.setContent).toHaveBeenCalledWith('old body')
        expect(options.buildPayload).toHaveBeenCalledWith('Restored', 'old body')
    })
})
