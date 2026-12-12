import {
    DATE_NAME_WIDTHS,
    MERIDIEM_HOURS,
    MONTH_INDEXES,
    NAME_REFERENCE_SUNDAY,
    NAME_REFERENCE_YEAR,
    WEEKDAY_INDEXES
} from '@/shared/constants/template-formats'
import { ORDINAL_DAYS, ORDINAL_SUFFIXES } from '@/shared/constants/ordinal-suffixes'

const namesByLanguage = new Map()

const monthNames = (language, width) => {
    const formatter = new Intl.DateTimeFormat(language, { month: width })

    return MONTH_INDEXES.map((month) => formatter.format(new Date(NAME_REFERENCE_YEAR, month, 1)))
}

const weekdayNames = (language, width) => {
    const formatter = new Intl.DateTimeFormat(language, { weekday: width })

    return WEEKDAY_INDEXES.map((day) => formatter.format(
        new Date(NAME_REFERENCE_YEAR, 0, NAME_REFERENCE_SUNDAY + day)
    ))
}

const meridiemNames = (language) => {
    const formatter = new Intl.DateTimeFormat(language, { hour: 'numeric', hour12: true })

    return MERIDIEM_HOURS.map((hour) => (
        formatter
            .formatToParts(new Date(NAME_REFERENCE_YEAR, 0, 1, hour))
            .find(({ type }) => type === 'dayPeriod')?.value.toLowerCase() ?? ''
    ))
}

const ordinalSuffix = (language, day, categories) => {
    const rule = ORDINAL_SUFFIXES[language]

    if (!rule) return ''
    if (Array.isArray(rule)) return rule[day - 1]

    return rule[categories.select(day)] ?? rule.other
}

const ordinalNames = (language) => {
    const categories = new Intl.PluralRules(language, { type: 'ordinal' })

    return ORDINAL_DAYS.map((day) => `${day}${ordinalSuffix(language, day, categories)}`)
}

export const getDateNames = (language) => {
    if (!namesByLanguage.has(language)) {
        namesByLanguage.set(language, [
            ...monthNames(language, DATE_NAME_WIDTHS.LONG),
            ...monthNames(language, DATE_NAME_WIDTHS.SHORT),
            ...weekdayNames(language, DATE_NAME_WIDTHS.LONG),
            ...weekdayNames(language, DATE_NAME_WIDTHS.SHORT),
            ...meridiemNames(language),
            ...ordinalNames(language)
        ])
    }

    return namesByLanguage.get(language)
}
