import cases from '../../../../crates/core/tests/fixtures/state-documents.json'

import { parseDailyNoteSettings, serializeDailyNoteSettings } from '@/shared/utils/daily-note-settings'
import { parseDrawer, serializeDrawer } from '@/shared/utils/drawer-state'
import { parseRecents, serializeRecents } from '@/shared/utils/recents-state'
import { parseSearches, serializeSearches } from '@/features/search/utils/searches-state'
import { STATE_FILES } from '@/shared/constants/repository-state'

const roundTrips = {
    [STATE_FILES.PINNED]: (data) => (Array.isArray(data) ? data : []),
    [STATE_FILES.RECENTS]: (data) => serializeRecents(parseRecents(data)),
    [STATE_FILES.DRAWER]: (data) => serializeDrawer(parseDrawer(data)),
    [STATE_FILES.SEARCHES]: (data) => serializeSearches(parseSearches(data)),
    [STATE_FILES.DAILY_NOTES]: (data) => serializeDailyNoteSettings(parseDailyNoteSettings(data))
}

describe('state files shared with the core', () => {
    test.each(Object.keys(roundTrips))('reads %s like the core does', (file) => {
        cases[file].forEach(({ input, expected }) => {
            expect(roundTrips[file](input)).toEqual(expected)
        })
    })
})
