import { parseNoteMarkdown, renderReadHtml } from '../../shared/markdown-dom-render-html'
import { createReadCache, resolveReadContext } from '../read-resolution'
import { findPendingFenceLanguages } from '../syntax-highlighting/preview-code-highlight'
import { footnoteTail } from './footnotes'

export const createWindowRenderer = ({ source, services }) => {
    const state = { cache: createReadCache() }

    const renderFooter = async (text) => {
        const parsed = parseNoteMarkdown(text)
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
            const { text, footnotes } = await source.read(block.position)

            if (block.footer) return renderFooter(text)

            await Promise.allSettled(findPendingFenceLanguages(text).map((language) => language.load()))

            const parsed = parseNoteMarkdown(text, footnotes)
            const context = await resolveReadContext(parsed, services(), state.cache)

            return renderReadHtml(parsed, context)
        }
    }
}
