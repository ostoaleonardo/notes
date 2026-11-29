import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'

import { pasteUrlOverSelection } from '@/features/editor/dom/markdown-dom-paste'

const createView = (doc, anchor, head) => new EditorView({
    state: EditorState.create({ doc, selection: { anchor, head }, extensions: [pasteUrlOverSelection] })
})

const paste = (view, text) => {
    const event = new Event('paste', { bubbles: true, cancelable: true })
    event.clipboardData = { getData: () => text }
    view.contentDOM.dispatchEvent(event)

    return event
}

describe('paste url over selection', () => {
    test('turns the selected text into a link to the pasted url', () => {
        const view = createView('read the docs today', 9, 13)

        const event = paste(view, ' https://example.com/docs ')

        expect(view.state.doc.toString()).toBe('read the [docs](https://example.com/docs) today')
        expect(event.defaultPrevented).toBe(true)
    })

    test('pastes plain text as is over the selection', () => {
        const view = createView('read the docs', 9, 13)

        paste(view, 'not a url')

        expect(view.state.doc.toString()).toBe('read the not a url')
    })

    test('pastes a url as is when nothing is selected', () => {
        const view = createView('read ', 5, 5)

        paste(view, 'https://example.com')

        expect(view.state.doc.toString()).toBe('read https://example.com')
    })
})
