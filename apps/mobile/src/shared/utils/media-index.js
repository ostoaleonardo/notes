import { AppState } from 'react-native'

import { APP_STATES } from '@/shared/constants/app-state'
import { MEDIA_CACHES } from '@/shared/constants/media-caches'

const cache = new Map()
let revision = 0
const listeners = new Set()

export const getMediaRevision = () => revision

export const subscribeMediaRevision = (listener) => {
    listeners.add(listener)

    return () => listeners.delete(listener)
}

export const invalidateMediaIndex = () => {
    cache.clear()
    revision += 1
    listeners.forEach((listener) => listener())
}

const once = (kind, repositoryId, load) => {
    if (cache.get(kind)?.repositoryId !== repositoryId) {
        cache.set(kind, { repositoryId, result: load(repositoryId) })
    }

    return cache.get(kind).result
}

export const getAttachmentListing = (repositoryId, scanAttachments) => (
    once(MEDIA_CACHES.LISTING, repositoryId, scanAttachments)
)

export const getAttachmentIndex = (repositoryId, refreshAttachments) => (
    once(MEDIA_CACHES.INDEX, repositoryId, refreshAttachments)
)

AppState.addEventListener('change', (state) => {
    if (state === APP_STATES.ACTIVE) invalidateMediaIndex()
})
