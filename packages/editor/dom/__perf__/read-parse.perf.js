import { parseNoteMarkdown } from '../../shared/markdown-dom-render-html'
import { buildDocument, measure, report } from '../../../../apps/mobile/jest/perf-fixtures'

const SIZES = [1000000, 3000000]
const BUDGET_MS = { 1000000: 500, 3000000: 1500 }

test.each(SIZES)('parses a %i character note with many footnotes within budget', (size) => {
    const text = buildDocument(size)
    const elapsed = measure(() => parseNoteMarkdown(text), 1)

    report(`read parse ${size}`, [`${elapsed.toFixed(0)} ms`])

    expect(elapsed).toBeLessThan(BUDGET_MS[size])
}, 120000)
