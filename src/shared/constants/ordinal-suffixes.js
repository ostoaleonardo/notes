const DAYS_IN_MONTH = 31

const dutchSuffix = (day) => (day === 1 || day === 8 || day >= 20 ? 'ste' : 'de')

const TURKISH_SUFFIXES = [
    'inci', 'nci', 'üncü', 'üncü', 'inci', 'ncı', 'nci', 'inci', 'uncu', 'uncu',
    'inci', 'nci', 'üncü', 'üncü', 'inci', 'ncı', 'nci', 'inci', 'uncu', 'nci',
    'inci', 'nci', 'üncü', 'üncü', 'inci', 'ncı', 'nci', 'inci', 'uncu', 'uncu',
    'inci'
].map((suffix) => `'${suffix}`)

export const ORDINAL_SUFFIXES = {
    en: { one: 'st', two: 'nd', few: 'rd', other: 'th' },
    es: { other: 'º' },
    fr: { one: 'er', other: 'e' },
    it: { other: 'º' },
    pt: { other: 'º' },
    de: { other: '.' },
    cs: { other: '.' },
    sv: { one: ':a', other: ':e' },
    ru: { other: '-го' },
    uk: { other: '-го' },
    ja: { other: '日' },
    ko: { other: '일' },
    ar: { other: '' },
    nl: Array.from({ length: DAYS_IN_MONTH }, (_, index) => dutchSuffix(index + 1)),
    tr: TURKISH_SUFFIXES
}

export const ORDINAL_DAYS = Array.from({ length: DAYS_IN_MONTH }, (_, index) => index + 1)
