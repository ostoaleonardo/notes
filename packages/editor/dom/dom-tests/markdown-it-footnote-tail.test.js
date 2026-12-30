import MarkdownIt from 'markdown-it'
import footnote from 'markdown-it-footnote'

import { linearFootnotes } from '../markdown-it-footnote-tail'

const original = new MarkdownIt().use(footnote)
const linear = new MarkdownIt().use(footnote).use(linearFootnotes)

const DOCUMENTS = {
    'a single definition': 'text[^1]\n\n[^1]: note',
    'repeated references': 'a[^x] b[^x] c[^y]\n\n[^x]: first\n[^y]: second',
    'inline footnotes': 'a^[inline *note*] b',
    'mixed inline and defined': 'a^[one] b[^2] c^[three]\n\n[^2]: two',
    'definitions before references': '[^a]: early\n\ntext[^a]',
    'multi paragraph definition': 'x[^m]\n\n[^m]: first\n\n    second\n\n    - item',
    'definition ending in a list': 'x[^l]\n\n[^l]: intro\n\n    - item',
    'unused definition': 'text\n\n[^z]: unused',
    'missing definition': 'text[^missing]',
    'no footnotes': '# title\n\nparagraph',
    'many footnotes': Array.from({ length: 200 }, (_, i) => `p${i}[^${i}]\n\n[^${i}]: n${i}`).join('\n\n')
}

describe('linear footnote tail', () => {
    test.each(Object.entries(DOCUMENTS))('renders %s like the original rule', (_, document) => {
        expect(linear.render(document)).toBe(original.render(document))
    })
})
