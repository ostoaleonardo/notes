import { AppState } from 'react-native'

import { APP_STATES } from '@/shared/constants/app-state'

let cached = null

export const invalidateMediaIndex = () => {
    cached = null
}

export const getAttachmentListing = (repositoryId, scanAttachments) => {
    if (cached?.repositoryId !== repositoryId) cached = { repositoryId, listing: scanAttachments(repositoryId) }

    return cached.listing
}

AppState.addEventListener('change', (state) => {
    if (state === APP_STATES.ACTIVE) invalidateMediaIndex()
})
