import {
    isSameRepositorySettings,
    parseRepositorySettings,
    serializeRepositorySettings
} from '../repository-settings'

import { DEFAULT_REPOSITORY_SETTINGS } from '@/shared/constants/repository-settings'

describe('parse repository settings', () => {
    test('uses the defaults for invalid data', () => {
        expect(parseRepositorySettings(null)).toEqual({ ...DEFAULT_REPOSITORY_SETTINGS, rest: {} })
        expect(parseRepositorySettings([])).toEqual({ ...DEFAULT_REPOSITORY_SETTINGS, rest: {} })
    })

    test('reads valid values and ignores the ones with a wrong type', () => {
        const settings = parseRepositorySettings({
            newFileLocation: 'folder',
            newFileFolderPath: 3,
            attachmentFolderPath: './media',
            useMarkdownLinks: true,
            alwaysUpdateLinks: 'yes'
        })

        expect(settings).toMatchObject({
            newFileLocation: 'folder',
            newFileFolderPath: DEFAULT_REPOSITORY_SETTINGS.newFileFolderPath,
            attachmentFolderPath: './media',
            useMarkdownLinks: true,
            alwaysUpdateLinks: false
        })
    })

    test('preserves unknown fields when serializing', () => {
        const settings = parseRepositorySettings({ newLinkFormat: 'shortest' })

        expect(serializeRepositorySettings(settings)).toEqual({
            ...DEFAULT_REPOSITORY_SETTINGS,
            newLinkFormat: 'shortest'
        })
    })
})

describe('compare repository settings', () => {
    const settings = parseRepositorySettings({})

    test('treats equal settings as the same', () => {
        expect(isSameRepositorySettings(settings, { ...settings })).toBe(true)
    })

    test('detects a change in any field', () => {
        expect(isSameRepositorySettings(settings, { ...settings, useMarkdownLinks: true }))
            .toBe(false)
        expect(isSameRepositorySettings(settings, { ...settings, attachmentFolderPath: '/' }))
            .toBe(false)
    })
})
