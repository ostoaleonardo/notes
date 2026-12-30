import { repositoryEngine } from '@/shared/utils/repository-engine'

import { splitBody } from '@notes/shared/utils/note-body-of'

import { NOTE_READ_BATCH_SIZE } from '@/shared/constants/file-storage'
import { NOTE_READ_PROBLEMS, NOTE_UNREADABLE_ERROR } from '@/shared/constants/note-body'
import {
    NOTE_BODY_CACHE_MAX_NOTES,
    NOTE_BODY_KEY_SEPARATOR,
    NOTE_BODY_PIN_MAX_NOTES
} from '@/shared/constants/note-body'

export class NoteUnreadableError extends Error {
    constructor(path, problem) {
        super(`${NOTE_UNREADABLE_ERROR}: ${path} (${problem})`)
        this.name = 'NoteUnreadableError'
        this.problem = problem
    }
}

const getKey = (note) => `${note.path}${NOTE_BODY_KEY_SEPARATOR}${note.updatedAt}`

export const createNoteBodyLoader = ({
    readNotes,
    readProblem,
    maxNotes = NOTE_BODY_CACHE_MAX_NOTES,
    maxPinned = NOTE_BODY_PIN_MAX_NOTES
}) => {
    const cache = new Map()
    const pinned = new Map()
    let repositoryId = null

    const bind = (nextRootUri) => {
        if (nextRootUri === repositoryId) return

        repositoryId = nextRootUri
        cache.clear()
        pinned.clear()
    }

    const pin = (note, body) => {
        pinned.delete(note.path)
        pinned.set(note.path, { updatedAt: note.updatedAt, body })

        while (pinned.size > maxPinned) pinned.delete(pinned.keys().next().value)
    }

    const peek = (note) => {
        if (note.note !== undefined) return note.note

        const entry = pinned.get(note.path)

        return entry?.updatedAt === note.updatedAt ? entry.body : undefined
    }

    const remember = (key, body) => {
        cache.delete(key)
        cache.set(key, body)

        while (cache.size > maxNotes) cache.delete(cache.keys().next().value)
    }

    const readMissing = async (missing, bodies, unreadable) => {
        for (let start = 0; start < missing.length; start += NOTE_READ_BATCH_SIZE) {
            const batch = missing.slice(start, start + NOTE_READ_BATCH_SIZE)
            const texts = await readNotes(repositoryId, batch.map((note) => note.path))

            batch.forEach((note, index) => {
                if (texts[index] == null) {
                    unreadable.add(note.path)
                    bodies.set(note.path, '')
                    return
                }

                const body = splitBody(texts[index])

                remember(getKey(note), body)
                bodies.set(note.path, body)
            })
        }
    }

    const fetch = async (notes) => {
        const bodies = new Map()
        const unreadable = new Set()
        const missing = []

        for (const note of notes) {
            const key = getKey(note)
            const known = peek(note)

            if (known !== undefined) {
                bodies.set(note.path, known)
            } else if (cache.has(key)) {
                bodies.set(note.path, cache.get(key))
                remember(key, cache.get(key))
            } else {
                missing.push(note)
            }
        }

        await readMissing(missing, bodies, unreadable)

        return { bodies, unreadable }
    }

    const load = async (notes) => (await fetch(notes)).bodies

    const get = async (note) => (await load([note])).get(note.path)

    const open = async (note) => {
        const { bodies, unreadable } = await fetch([note])

        if (unreadable.has(note.path)) {
            const problem = await readProblem(repositoryId, note.path)

            throw new NoteUnreadableError(note.path, problem ?? NOTE_READ_PROBLEMS.UNREADABLE)
        }

        return bodies.get(note.path)
    }

    return { load, get, open, pin, peek, bind }
}

export const noteBodies = createNoteBodyLoader({
    readNotes: (repositoryId, paths) => repositoryEngine.readNotes(repositoryId, paths),
    readProblem: (repositoryId, path) => repositoryEngine.noteReadProblem(repositoryId, path)
})
