const schema = require('../src/shared/constants/state-schema.json')

const { recentNotes: RECENT_NOTES_LIMIT, recentSearches: RECENT_SEARCHES_LIMIT } = schema.limits
const DRAWER = schema['drawer.json']
const DAILY_NOTES = schema['daily-notes.json']

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const object = (value) => (isObject(value) ? value : {})
const array = (value) => (Array.isArray(value) ? value : [])
const text = (value, fallback = '') => (typeof value === 'string' ? value : fallback)
const texts = (value) => array(value).filter((entry) => typeof entry === 'string')
const oneOf = (value, { values, default: fallback }) => (
    values.includes(value) ? value : fallback
)

const pushFront = (values, value, limit) => (
    [value, ...values.filter((entry) => entry !== value)].slice(0, limit)
)

const notePath = (item) => (
    item?.type === 'file' && typeof item.path === 'string' && !item.subpath ? item.path : null
)

const setPinnedPaths = (items, { paths, now }) => {
    const next = new Set(paths)
    const kept = items.filter((item) => notePath(item) === null || next.has(notePath(item)))
    const present = new Set(kept.map(notePath))
    const added = [...next]
        .filter((path) => !present.has(path))
        .map((path) => ({ type: 'file', ctime: now, path }))

    return [...kept, ...added]
}

const toggleSaved = (saved, { query, matchCase }) => {
    const trimmed = query.trim()
    if (!trimmed) return saved

    const without = saved.filter((entry) => entry.query !== trimmed)

    return without.length < saved.length ? without : [{ query: trimmed, matchCase }, ...saved]
}

const assigned = (document, values) => ({
    ...document,
    ...Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined))
})

const allowed = (value, values) => (values.includes(value) ? value : undefined)

const accepts = ({ values, default: fallback }, value) => (
    values ? values.includes(value) : typeof value === typeof fallback
)

const settingsDocument = (fields) => ({
    normalize: (data) => {
        const source = object(data)

        return {
            ...source,
            ...Object.fromEntries(Object.entries(fields).map(([name, field]) => [
                name,
                accepts(field, source[name]) ? source[name] : field.default
            ]))
        }
    },
    actions: {
        set: (document, { values }) => assigned(document, Object.fromEntries(
            Object.entries(values).filter(([name, value]) => (
                name in fields && accepts(fields[name], value)
            ))
        ))
    }
})

const DOCUMENTS = {
    'appearance.json': settingsDocument(schema['appearance.json']),
    'repository.json': settingsDocument(schema['repository.json']),
    'file-recovery.json': settingsDocument(schema['file-recovery.json']),
    'pinned.json': {
        normalize: array,
        actions: { setPaths: setPinnedPaths }
    },
    'recents.json': {
        normalize: (data) => {
            const { active, recents, ...rest } = object(data)

            return { ...rest, active: text(active), recents: texts(recents) }
        },
        actions: {
            register: (document, { path }) => ({
                ...document,
                active: path,
                recents: pushFront(document.recents, path, RECENT_NOTES_LIMIT)
            }),
            remove: (document, { path }) => ({
                ...document,
                recents: document.recents.filter((entry) => entry !== path)
            }),
            clear: (document) => ({ ...document, recents: [] }),
            clearActive: (document) => ({ ...document, active: '' })
        }
    },
    'drawer.json': {
        normalize: (data) => {
            const { sort, tagSort, view, collapsed, ...rest } = object(data)

            return {
                ...rest,
                sort: oneOf(sort, DRAWER.sort),
                tagSort: oneOf(tagSort, DRAWER.tagSort),
                view: oneOf(view, DRAWER.view),
                collapsed: texts(collapsed)
            }
        },
        actions: {
            set: (document, { sort, tagSort, view }) => assigned(document, {
                sort: allowed(sort, DRAWER.sort.values),
                tagSort: allowed(tagSort, DRAWER.tagSort.values),
                view: allowed(view, DRAWER.view.values)
            }),
            setCollapsed: (document, { paths }) => ({ ...document, collapsed: paths })
        }
    },
    'searches.json': {
        normalize: (data) => {
            const { sort, matchCase, moreContext, saved, recent, ...rest } = object(data)

            return {
                ...rest,
                sort: oneOf(sort, DRAWER.sort),
                matchCase: matchCase === true,
                moreContext: moreContext === true,
                saved: array(saved)
                    .filter((entry) => isObject(entry) && typeof entry.query === 'string')
                    .map((entry) => ({ query: entry.query, matchCase: entry.matchCase === true })),
                recent: texts(recent)
            }
        },
        actions: {
            toggleSaved: (document, action) => ({
                ...document,
                saved: toggleSaved(document.saved, action)
            }),
            removeSaved: (document, { query }) => ({
                ...document,
                saved: document.saved.filter((entry) => entry.query !== query)
            }),
            registerRecent: (document, { query }) => (
                query
                    ? {
                        ...document,
                        recent: pushFront(document.recent, query, RECENT_SEARCHES_LIMIT)
                    }
                    : document
            ),
            removeRecent: (document, { query }) => ({
                ...document,
                recent: document.recent.filter((entry) => entry !== query)
            }),
            set: (document, { sort, matchCase, moreContext }) => assigned(document, {
                sort: allowed(sort, DRAWER.sort.values),
                matchCase,
                moreContext
            })
        }
    },
    'daily-notes.json': {
        normalize: (data) => {
            const { folder, format, template, ...rest } = object(data)

            return {
                ...rest,
                folder: text(folder),
                format: text(format, DAILY_NOTES.format.default),
                template: text(template)
            }
        },
        actions: {
            set: (document, { folder, format, template }) => (
                assigned(document, { folder, format, template })
            )
        }
    }
}

const stateNormalize = (name, json) => JSON.stringify(DOCUMENTS[name].normalize(JSON.parse(json)))

const stateApply = (name, json, action) => {
    const { normalize, actions } = DOCUMENTS[name]
    const current = normalize(JSON.parse(json))
    const parsed = JSON.parse(action)
    const next = JSON.stringify(actions[parsed.type](current, parsed))

    return next === JSON.stringify(current) ? null : next
}

module.exports = { RECENT_NOTES_LIMIT, RECENT_SEARCHES_LIMIT, stateNormalize, stateApply }
