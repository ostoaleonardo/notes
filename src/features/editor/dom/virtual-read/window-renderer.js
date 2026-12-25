import { parseNoteMarkdown, renderReadHtml } from '../../shared/markdown-dom-render-html'
import { createReadCache, resolveReadContext } from '../read-resolution'
import { findPendingFenceLanguages } from '../syntax-highlighting/preview-code-highlight'
import { indexDefinitions, withDefinitions } from './definitions'
import { footerReferences, footnoteSeed, footnoteTail } from './footnotes'

export const createWindowRenderer = ({ source, services }) => {
    const state = { cache: createReadCache(), definitions: null }

    const loadDefinitions = async () => {
        if (!state.definitions) {
            const ranges = source.definitions.map((definition) => [definition.start, definition.end])
            state.definitions = ranges.length ? source.read(ranges).then(indexDefinitions) : Promise.resolve(new Map())
        }

        return state.definitions
    }

    const renderFooter = async () => {
        const definitions = await loadDefinitions()
        const parsed = parseNoteMarkdown(withDefinitions(footerReferences(source.footnotes), definitions))
        const tail = footnoteTail(parsed)

        if (!tail) return ''

        const context = await resolveReadContext(tail, services(), state.cache)

        return renderReadHtml(tail, context)
    }

    return {
        reset: () => {
            state.cache = createReadCache()
        },
        render: async (block) => {
            if (block.footer) return renderFooter()

            const [[text], definitions] = await Promise.all([
                source.read([[block.start, block.end]]),
                loadDefinitions()
            ])
            await Promise.allSettled(findPendingFenceLanguages(text).map((language) => language.load()))

            const parsed = parseNoteMarkdown(withDefinitions(text, definitions), footnoteSeed(block, source.footnotes))
            const context = await resolveReadContext(parsed, services(), state.cache)

            return renderReadHtml(parsed, context)
        }
    }
}
