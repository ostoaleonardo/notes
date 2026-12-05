import { SETTINGS, SETTINGS_FILES } from '@/shared/constants/settings-schema'

const isPlainObject = (value) => (
    value !== null && typeof value === 'object' && !Array.isArray(value)
)

const isAllowed = (allowed, value) => (
    Array.isArray(allowed) ? allowed.includes(value) : allowed(value)
)

const buildCodec = (file) => {
    const entries = Object.entries(SETTINGS).filter(([, setting]) => setting.file === file)
    const fields = new Set(entries.map(([, { field }]) => field))

    const parse = (data) => {
        const source = isPlainObject(data) ? data : {}
        const rest = Object.fromEntries(
            Object.entries(source).filter(([field]) => !fields.has(field))
        )
        const values = Object.fromEntries(entries.map(([key, { field, values: allowed, defaultValue }]) => [
            key,
            isAllowed(allowed, source[field]) ? source[field] : defaultValue
        ]))

        return { values, rest }
    }

    const serialize = ({ values, rest }) => ({
        ...rest,
        ...Object.fromEntries(entries.map(([key, { field }]) => [field, values[key]]))
    })

    const isSame = (first, second) => entries.every(
        ([key]) => first.values[key] === second.values[key]
    )

    return { parse, serialize, isSame }
}

export const SETTINGS_CODECS = Object.fromEntries(
    SETTINGS_FILES.map((file) => [file, buildCodec(file)])
)
