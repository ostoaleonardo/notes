import { WIKI_LINK_SCHEME } from '@/shared/constants/wiki-links'
import { sanitizeHtml } from '@/shared/utils/sanitize-html'

describe('sanitize html', () => {
    test('removes a form element', () => {
        expect(sanitizeHtml('<form action="https://example.com"><p>a</p></form>')).not.toContain('<form')
    })

    test('removes a javascript link', () => {
        expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).not.toContain('javascript')
    })

    test('removes an event handler', () => {
        expect(sanitizeHtml('<img src="a.png" onerror="alert(1)">')).not.toContain('onerror')
    })

    test('keeps a wiki link', () => {
        const html = sanitizeHtml(`<a href="${WIKI_LINK_SCHEME}Note">Note</a>`)

        expect(html).toContain(`href="${WIKI_LINK_SCHEME}Note"`)
    })
})
