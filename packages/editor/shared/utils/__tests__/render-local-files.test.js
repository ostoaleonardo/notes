import { renderMarkdownRaw } from '@notes/editor/shared/markdown-dom-render-html'

const URL = 'file:///notes/pic.png'
const localMedia = new Map([[URL, 'data:image/png;base64,AAA']])

describe('images that point to files of the repository', () => {
    test('are drawn from a reference definition', () => {
        const html = renderMarkdownRaw(`![a][x]\n\n[x]: ${URL}`, { localMedia })

        expect(html).toContain('src="data:image/png;base64,AAA"')
        expect(html).not.toContain(URL)
    })

    test('keep any other local address blocked', () => {
        const html = renderMarkdownRaw('[a](file:///etc/hosts)', { localMedia })

        expect(html).not.toContain('href=')
    })
})
