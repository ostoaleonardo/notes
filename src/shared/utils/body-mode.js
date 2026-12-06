import { countIndexedNotes } from '@/shared/utils/index-notes'

import { BODYLESS_MIN_NOTES } from '@/shared/constants/body-mode'

export const createBodylessCheck = ({ count, minNotes = BODYLESS_MIN_NOTES }) => async (repositoryId) => {
    try {
        return (await count(repositoryId)) >= minNotes
    } catch {
        return false
    }
}

export const isBodylessRepository = createBodylessCheck({ count: countIndexedNotes })
