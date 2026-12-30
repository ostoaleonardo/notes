import {
    FOOTNOTE_BLOCK_RULE,
    FOOTNOTE_REFS_KEY_PREFIX,
    FOOTNOTE_SEED_ENV,
    FOOTNOTE_SEED_RULE
} from './constants/virtual-read'

const seedFootnotes = (state) => {
    const seed = state.env[FOOTNOTE_SEED_ENV]
    const footnotes = state.env.footnotes

    if (!seed?.length || !footnotes?.refs) return

    footnotes.list = footnotes.list || []

    seed.forEach(({ label, id, before }) => {
        const key = FOOTNOTE_REFS_KEY_PREFIX + label

        if (typeof footnotes.refs[key] === 'undefined') return

        footnotes.refs[key] = id
        footnotes.list[id] = { label, count: before }
    })
}

export const seededFootnotes = (md) => {
    md.core.ruler.after(FOOTNOTE_BLOCK_RULE, FOOTNOTE_SEED_RULE, seedFootnotes)
}
