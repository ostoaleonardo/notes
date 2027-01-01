import { parseNoteMarkdown } from '@notes/editor/shared/markdown-dom-render-html'

const cases = jest.requireActual('../../../../../crates/core/tests/fixtures/file_refs.json')

const fileName = (path) => path.split('/').pop().toLowerCase()

describe('files a note refers to', () => {
    test.each(cases.filter(({ inView }) => inView !== false))(
        'finds in the view the same files as the index: $name',
        ({ text, files }) => {
            expect(parseNoteMarkdown(text).mediaNames.map(fileName)).toEqual(files)
        }
    )
})
