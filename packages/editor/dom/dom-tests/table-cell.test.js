import { renderTableCell } from '../live-formatting/table-cell'

const references = {
    mediaMap: new Map([['a.png', 'data:a']]),
    resolvedLinks: new Map([['Gone', false]])
}

describe('table cell in live mode', () => {
    test('shows a sized image written with an escaped pipe', () => {
        const html = renderTableCell('![[a.png\\|40]]', references)

        expect(html).toContain('src="data:a"')
        expect(html).toContain('width="40"')
    })

    test('shows a markdown image with its resolved file', () => {
        expect(renderTableCell('![x\\|40](files/a.png)', {
            ...references,
            mediaMap: new Map([['files/a.png', 'data:path']])
        })).toContain('src="data:path"')
    })

    test('renders links by their alias and marks the missing ones', () => {
        expect(renderTableCell('[[Note\\|alias]]', references)).toMatch(/wiki-link[^>]*>alias</)
        expect(renderTableCell('[[Gone]]', references)).toContain('broken')
    })

    test('shows a chip for a file that does not exist', () => {
        const missing = { ...references, mediaMap: new Map([['no.png', null]]) }

        expect(renderTableCell('![[no.png]]', missing)).toContain('file-missing')
        expect(renderTableCell('![x](no.png)', missing)).toContain('file-missing')
    })

    test('links a heading of the same note', () => {
        expect(renderTableCell('[[#Part]]', references)).toMatch(/<a [^>]*wiki-link/)
    })

    test('keeps the anchor apart from the note name', () => {
        expect(renderTableCell('[[Note#Part]]', references)).toContain('Note &gt; Part')
    })
})
