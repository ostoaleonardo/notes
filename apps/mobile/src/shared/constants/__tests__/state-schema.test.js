import { ACCENT_COLORS } from '@notes/shared/constants/themes'
import { DELETE_BEHAVIORS } from '@/shared/constants/delete-behavior'
import { DRAWER_VIEWS } from '@/shared/constants/drawer-views'
import { EDITOR_DISPLAY_OPTIONS } from '@/shared/constants/editor-display'
import { HEADING_FONT_KEYS } from '@/shared/constants/heading-fonts'
import { NOTE_SORTS } from '@/shared/constants/note-sort'
import { PDF_EMBED_MODES } from '@/shared/constants/pdf-embed'
import { NEW_FILE_LOCATIONS } from '@/shared/constants/repository-settings'
import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { SETTINGS } from '@/shared/constants/settings-schema'
import { STARTUP_BEHAVIORS } from '@/shared/constants/startup-behavior'
import schema from '@notes/shared/constants/state-schema.json'
import { valuesOf } from '@notes/shared/constants/state-schema-values'
import { TAG_SORTS } from '@notes/shared/constants/tags'
import { THEME_MODES } from '@/shared/constants/theme-options'

const { APPEARANCE, DRAWER, REPOSITORY } = STATE_FILES

const sorted = (values) => [...values].map(String).sort()

const names = [
    [APPEARANCE, 'theme', Object.values(THEME_MODES)],
    [APPEARANCE, 'accent', Object.keys(ACCENT_COLORS)],
    [APPEARANCE, 'headingFont', Object.values(HEADING_FONT_KEYS)],
    [REPOSITORY, 'startupBehavior', Object.values(STARTUP_BEHAVIORS)],
    [REPOSITORY, 'deleteBehavior', Object.values(DELETE_BEHAVIORS)],
    [REPOSITORY, 'pdfEmbed', Object.values(PDF_EMBED_MODES)],
    [REPOSITORY, 'newFileLocation', Object.values(NEW_FILE_LOCATIONS)],
    [DRAWER, 'sort', Object.values(NOTE_SORTS)],
    [DRAWER, 'tagSort', Object.values(TAG_SORTS)],
    [DRAWER, 'view', Object.values(DRAWER_VIEWS)],
    ...EDITOR_DISPLAY_OPTIONS
        .filter(({ options }) => options)
        .map(({ name, options }) => [REPOSITORY, name, Object.keys(options)])
]

describe('settings declared by the app', () => {
    test.each(names)('names the values of %s %s the core allows', (file, field, values) => {
        expect(sorted(values)).toEqual(sorted(valuesOf(file, field)))
    })

    test('stores every setting in a field the core knows', () => {
        Object.values(SETTINGS).forEach(({ file, field }) => {
            expect(schema[file]).toHaveProperty(field)
        })
    })
})
