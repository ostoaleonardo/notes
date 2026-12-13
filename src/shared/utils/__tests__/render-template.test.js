import RepositoryEngine from 'repository-engine'

import { renderTemplate } from '../render-template'

describe('render template through the core', () => {
    beforeEach(() => {
        jest.spyOn(RepositoryEngine, 'renderTemplate').mockReturnValue('rendered')
    })

    afterEach(() => {
        jest.restoreAllMocks()
    })

    test('sends the local date and time of now as parts', () => {
        renderTemplate('{{date}}', {
            language: 'es',
            now: new Date(2026, 11, 25, 15, 30, 45)
        })

        expect(RepositoryEngine.renderTemplate).toHaveBeenCalledWith(
            '{{date}}',
            '',
            [2026, 12, 25, 15, 30, 45, 5],
            'es',
            '',
            ''
        )
    })

    test('sends the title and the configured formats', () => {
        renderTemplate('x', {
            title: 'Plan',
            language: 'fr',
            dateFormat: 'DD/MM/YYYY',
            timeFormat: 'h:mm A',
            now: new Date(2026, 0, 1)
        })

        expect(RepositoryEngine.renderTemplate).toHaveBeenCalledWith(
            'x',
            'Plan',
            expect.any(Array),
            'fr',
            'DD/MM/YYYY',
            'h:mm A'
        )
    })

    test('returns what the core renders', () => {
        expect(renderTemplate('x', { now: new Date(2026, 0, 1) })).toBe('rendered')
    })
})
