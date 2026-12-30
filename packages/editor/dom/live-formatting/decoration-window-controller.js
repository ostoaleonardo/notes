import { ViewPlugin } from '@codemirror/view'

import { decorationWindowField, moveDecorationWindow, nextWindow } from './decoration-window'

export const decorationWindowController = ViewPlugin.fromClass(class {
    constructor(view) {
        this.view = view
        this.scheduled = false
        this.destroyed = false
        this.schedule()
    }

    update(update) {
        if (update.viewportChanged || update.docChanged) this.schedule()
    }

    destroy() {
        this.destroyed = true
    }

    schedule() {
        if (this.scheduled) return

        this.scheduled = true

        queueMicrotask(() => {
            this.scheduled = false
            if (this.destroyed) return

            const { state, viewport } = this.view
            const target = nextWindow(state.doc, state.field(decorationWindowField), viewport)

            if (target) this.view.dispatch({ effects: moveDecorationWindow.of(target) })
        })
    }
})
