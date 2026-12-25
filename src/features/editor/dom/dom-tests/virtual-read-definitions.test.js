import { indexDefinitions, withDefinitions } from '../virtual-read/definitions'

const defs = indexDefinitions([
    '[Home]: https://example.com\n',
    '[^1]: first footnote\n    continued\n',
    '[unused]: https://unused.test\n'
])

describe('definitions hoisted into a window', () => {
    test('appends the reference definition a block links to', () => {
        const text = withDefinitions('see [the site][home]', defs)

        expect(text).toBe('see [the site][home]\n\n[Home]: https://example.com')
    })

    test('appends a footnote definition with its continuation', () => {
        const text = withDefinitions('claim[^1]', defs)

        expect(text).toContain('[^1]: first footnote\n    continued')
    })

    test('matches labels ignoring case and extra spaces', () => {
        expect(withDefinitions('[x][ HOME ]', defs)).toContain('[Home]: https://example.com')
    })

    test('leaves a block that references nothing untouched', () => {
        expect(withDefinitions('plain [text] here', defs)).toBe('plain [text] here')
    })

    test('does not add a definition nobody references', () => {
        expect(withDefinitions('[a][home]', defs)).not.toContain('unused')
    })

    test('keeps the first definition when a label repeats', () => {
        const repeated = indexDefinitions(['[a]: one\n', '[a]: two\n'])

        expect(withDefinitions('[x][a]', repeated)).toContain('[a]: one')
    })

    test('returns the block as is when the note has no definitions', () => {
        expect(withDefinitions('[x][a]', indexDefinitions([]))).toBe('[x][a]')
    })

    test('renders the hoisted link in a window parsed on its own', async () => {
        const { renderMarkdownHtml } = require('../../shared/markdown-dom-render-html')

        expect(renderMarkdownHtml(withDefinitions('see [the site][home]', defs))).toContain(
            'href="https://example.com"'
        )
    })
})
