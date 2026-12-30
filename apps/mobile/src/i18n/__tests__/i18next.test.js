import i18next from '@/i18n/i18next'

describe('i18next setup', () => {
    test('keeps interpolated values unescaped', () => {
        const title = 'Tom & Jerry <draft>/notes'

        expect(i18next.t('message.wiki_links.missing.message', { title })).toContain(title)
    })

    test('pluralizes with count', () => {
        expect(i18next.t('search.results', { count: 1 })).toBe('1 result')
        expect(i18next.t('search.results', { count: 2 })).toBe('2 results')
    })
})
