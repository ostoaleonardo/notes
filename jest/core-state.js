const RECENT_NOTES_LIMIT = 10
const RECENT_SEARCHES_LIMIT = 5
const NOTE_SORTS = [
    'name-asc',
    'name-desc',
    'modified-desc',
    'modified-asc',
    'created-desc',
    'created-asc'
]
const TAG_SORTS = ['name-asc', 'name-desc', 'count-desc', 'count-asc']
const DRAWER_VIEWS = ['notes', 'templates', 'tags', 'files']

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const object = (value) => (isObject(value) ? value : {})
const array = (value) => (Array.isArray(value) ? value : [])
const text = (value, fallback = '') => (typeof value === 'string' ? value : fallback)
const texts = (value) => array(value).filter((entry) => typeof entry === 'string')
const oneOf = (value, allowed) => (allowed.includes(value) ? value : allowed[0])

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

const DOCUMENTS = {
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
                sort: oneOf(sort, NOTE_SORTS),
                tagSort: oneOf(tagSort, TAG_SORTS),
                view: oneOf(view, DRAWER_VIEWS),
                collapsed: texts(collapsed)
            }
        },
        actions: {
            set: (document, { sort, tagSort, view }) => assigned(document, {
                sort: allowed(sort, NOTE_SORTS),
                tagSort: allowed(tagSort, TAG_SORTS),
                view: allowed(view, DRAWER_VIEWS)
            }),
            setCollapsed: (document, { paths }) => ({ ...document, collapsed: paths })
        }
    },
    'searches.json': {
        normalize: (data) => {
            const { sort, matchCase, moreContext, saved, recent, ...rest } = object(data)

            return {
                ...rest,
                sort: oneOf(sort, NOTE_SORTS),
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
                sort: allowed(sort, NOTE_SORTS),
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
                format: text(format, 'YYYY-MM-DD'),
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
