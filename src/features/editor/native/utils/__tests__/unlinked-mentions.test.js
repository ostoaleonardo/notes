import { buildUnlinkedMentionsHtml } from '../unlinked-mentions'

describe('build unlinked mentions html', () => {
    test('returns an empty string when there are no mentions', () => {
        expect(buildUnlinkedMentionsHtml([], 'Mentions', 'Link')).toBe('')
    })

    test('renders an open link and a link action per note', () => {
        const result = buildUnlinkedMentionsHtml(
            [{ path: 'a b', title: '<Note>' }],
            'Mentions',
            'Link'
        )

        expect(result).toContain('href="wikilink://a%20b"')
        expect(result).toContain('href="linkmention://a%20b"')
        expect(result).toContain('&lt;Note&gt;')
        expect(result).toContain('>Link<')
    })
})
