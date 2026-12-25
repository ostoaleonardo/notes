const fs = require('fs')
const path = require('path')
const MarkdownIt = require('markdown-it')
const footnote = require('markdown-it-footnote')

const CASES = {
    'first reference order': 'one[^b] two[^a]\n\n[^a]: A\n\n[^b]: B\n',
    'repeated reference': 'x[^a] y[^a]\n\nz[^a] w[^b]\n\n[^a]: A\n\n[^b]: B\n',
    'reference before and after definition': '[^a]: A\n\ntext[^a]\n\nmore[^a]\n',
    'undefined reference is plain text': 'text[^a] and [^missing]\n\n[^a]: A\n',
    'defined but never referenced': 'plain\n\n[^a]: A\n',
    'inside inline code': 'use `[^a]` and then[^a]\n\n[^a]: A\n',
    'inside double backtick code': 'use ``[^a] ` x`` text[^b]\n\n[^a]: A\n\n[^b]: B\n',
    'escaped reference': 'plain \\[^a] and real[^a]\n\n[^a]: A\n',
    'inside a fenced block': '```\n[^a]\n```\n\nreal[^b]\n\n[^a]: A\n\n[^b]: B\n',
    'label with a space is not a footnote': 'x[^a b] y[^a]\n\n[^a]: A\n\n[^a b]: nope\n',
    'labels are case sensitive': 'x[^A] y[^a]\n\n[^a]: lower\n\n[^A]: upper\n',
    'reference inside a definition body': 'start[^a]\n\n[^a]: body with[^b]\n\n[^b]: B\n',
    'numeric labels out of order': 'x[^3] y[^1] z[^2]\n\n[^1]: one\n\n[^2]: two\n\n[^3]: three\n',
    'reference at the start of a line': '[^a] begins this line\n\n[^a]: A\n',
    'indented definition marker': 'x[^a]\n\n   [^a]: A\n',
    'reference with a colon after it': 'see [^a]: and more\n\n[^a]: A\n'
}

const parse = (text) => {
    const md = new MarkdownIt().use(footnote)
    const env = {}

    md.parse(text, env)

    const list = (env.footnotes && env.footnotes.list) || []

    return list.map((entry) => ({ label: entry.label, references: entry.count }))
}

const cases = Object.entries(CASES).map(([name, text]) => ({ name, text, footnotes: parse(text) }))

fs.writeFileSync(path.join(__dirname, 'footnotes.json'), `${JSON.stringify(cases, null, '\t')}\n`)
