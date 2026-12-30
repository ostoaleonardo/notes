import { renderMarkdownHtml } from '../../shared/markdown-dom-render-html'

describe('render sanitized html', () => {
    test('removes a form so a button cannot submit it', () => {
        const html = renderMarkdownHtml(
            '<form action="https://example.com"><button>go</button></form>'
        )

        expect(html).not.toContain('<form')
        expect(html).not.toContain('example.com')
    })

    test('removes the form attributes from a button', () => {
        const html = renderMarkdownHtml('<button formaction="https://example.com" form="x">go</button>')

        expect(html).not.toContain('formaction')
        expect(html).not.toContain('example.com')
    })

    test('removes style, select and textarea elements', () => {
        const html = renderMarkdownHtml(
            '<style>body{display:none}</style><select><option>a</option></select><textarea>t</textarea>'
        )

        expect(html).not.toMatch(/<(style|select|textarea)/)
    })

    test('keeps the checkbox of a task item', () => {
        expect(renderMarkdownHtml('<input type="checkbox" disabled>')).toContain('<input')
    })
})
