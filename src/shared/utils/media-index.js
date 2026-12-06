import { AppState } from 'react-native'

import { APP_STATES } from '@/shared/constants/app-state'

let cached = null

export const invalidateMediaIndex = () => {
    cached = null
}

export const getAttachmentEntries = (repositoryId, scanAttachments) => {
    if (cached?.repositoryId !== repositoryId) cached = { repositoryId, entries: scanAttachments(repositoryId) }

    return cached.entries
}

AppState.addEventListener('change', (state) => {
    if (state === APP_STATES.ACTIVE) invalidateMediaIndex()
})
