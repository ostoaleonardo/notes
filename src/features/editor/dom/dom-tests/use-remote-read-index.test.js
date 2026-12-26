import { useEffect } from 'react'
import { act } from 'react-dom/test-utils'
import { createRoot } from 'react-dom/client'

import { useRemoteReadIndex } from '../hooks/use-remote-read-index'

const columns = (bodyStart = 0) => ({
    version: 1,
    bodyStart,
    blocks: {
        starts: [],
        lengths: [],
        firstLines: [],
        lineCounts: [],
        forced: [],
        useCounts: [],
        uses: []
    },
    definitions: { starts: [], lengths: [], footnote: [] },
    footnotes: { labels: [], references: [], firstBlocks: [] },
    headings: { levels: [], texts: [], blocks: [] }
})

const indexWith = (bodyStart) => ({
    bodyStart,
    blocks: [],
    definitions: [],
    footnotes: [],
    headings: []
})

const Harness = ({ options, onIndex }) => {
    const index = useRemoteReadIndex(options)

    useEffect(() => {
        onIndex(index)
    }, [index, onIndex])

    return null
}

const mount = async (options) => {
    const seen = { current: undefined }
    const onIndex = (index) => { seen.current = index }
    const root = createRoot(document.createElement('div'))
    const render = (next) => act(async () => root.render(<Harness options={next} onIndex={onIndex} />))

    await render(options)

    return { seen, render }
}

describe('loading the read index from the note owner', () => {
    beforeEach(() => {
        global.IS_REACT_ACT_ENVIRONMENT = true
    })

    test('loads the index once the reader is enabled', async () => {
        const load = jest.fn().mockResolvedValue(columns())

        const { seen } = await mount({ enabled: true, version: 1, load })

        expect(seen.current).toEqual(indexWith(0))
    })

    test('does not ask for the index while the reader is disabled', async () => {
        const load = jest.fn().mockResolvedValue(columns())

        const { seen } = await mount({ enabled: false, version: 1, load })

        expect(load).not.toHaveBeenCalled()
        expect(seen.current).toBeNull()
    })

    test('loads the index again when the version changes', async () => {
        const load = jest.fn().mockResolvedValueOnce(columns(1)).mockResolvedValueOnce(columns(2))
        const { seen, render } = await mount({ enabled: true, version: 1, load })

        await render({ enabled: true, version: 2, load })

        expect(seen.current).toEqual(indexWith(2))
    })

    test('does not ask for the index before the note owner has one', async () => {
        const load = jest.fn().mockResolvedValue(columns())

        const { seen } = await mount({ enabled: true, version: 0, load })

        expect(load).not.toHaveBeenCalled()
        expect(seen.current).toBeNull()
    })

    test('asks once when the index becomes available after mounting', async () => {
        const load = jest.fn().mockResolvedValue(columns())
        const { seen, render } = await mount({ enabled: true, version: 0, load })

        await render({ enabled: true, version: 1, load })

        expect(load).toHaveBeenCalledTimes(1)
        expect(seen.current).toEqual(indexWith(0))
    })

    test('hides the index when the reader is disabled again', async () => {
        const load = jest.fn().mockResolvedValue(columns())
        const { seen, render } = await mount({ enabled: true, version: 1, load })

        await render({ enabled: false, version: 1, load })

        expect(seen.current).toBeNull()
    })
})
