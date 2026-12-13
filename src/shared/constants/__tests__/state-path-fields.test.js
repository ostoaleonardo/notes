import fs from 'fs'
import path from 'path'

import { SETTINGS } from '@/shared/constants/settings-schema'
import { STATE_FILES } from '@/shared/constants/repository-state'

const CONSTANTS_FILE = path.join(__dirname, '../../../../crates/core/src/state/constants.rs')

const coreField = (name) => (
    fs.readFileSync(CONSTANTS_FILE, 'utf8')
        .match(new RegExp(`${name}: &str = "([^"]*)"`))[1]
)

const repositoryFields = Object.values(SETTINGS)
    .filter(({ file }) => file === STATE_FILES.REPOSITORY)
    .map(({ field }) => field)

describe('paths rewritten by the core on rename', () => {
    test('uses the field names the app saves in the repository settings', () => {
        expect(repositoryFields).toContain(coreField('NEW_FILE_FOLDER_FIELD'))
        expect(repositoryFields).toContain(coreField('ATTACHMENT_FOLDER_FIELD'))
    })
})
