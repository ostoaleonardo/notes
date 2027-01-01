import { AppState } from 'react-native'

import { APP_STATES } from '@/shared/constants/app-state'

let cached = null
let revision = 0
const listeners = new Set()

export const getMediaRevision = () => revision

export const subscribeMediaRevision = (listener) => {
    listeners.add(listener)

    return () => listeners.delete(listener)
}

export const invalidateMediaIndex = () => {
    cached = null
    revision += 1
    listeners.forEach((listener) => listener())
}

export const getAttachmentListing = (repositoryId, scanAttachments) => {
    if (cached?.repositoryId !== repositoryId) cached = { repositoryId, listing: scanAttachments(repositoryId) }

    return cached.listing
}

AppState.addEventListener('change', (state) => {
    if (state === APP_STATES.ACTIVE) invalidateMediaIndex()
})
