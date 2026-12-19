const { buildViewFilters } = require('../with-markdown-intent')

const schemesOf = (filters) => filters
    .flatMap((filter) => filter.data)
    .map((data) => data.$['android:scheme'])
    .filter(Boolean)

describe('markdown view intent filters', () => {
    test('only declare the content scheme', () => {
        expect(new Set(schemesOf(buildViewFilters()))).toEqual(new Set(['content']))
    })

    test('never declare the file scheme', () => {
        expect(schemesOf(buildViewFilters())).not.toContain('file')
    })

    test('accept the markdown mime types', () => {
        const mimeTypes = buildViewFilters()[1].data.map((data) => data.$['android:mimeType'])

        expect(mimeTypes).toEqual(['text/markdown', 'text/x-markdown'])
    })
})
