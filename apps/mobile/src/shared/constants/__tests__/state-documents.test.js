import actions from '../../../../../../crates/core/tests/fixtures/state-actions.json'
import cases from '../../../../../../crates/core/tests/fixtures/state-documents.json'

import { stateApply, stateNormalize } from '../../../../jest/core-state'

describe('state files shared with the core', () => {
    test.each(Object.keys(cases))('reads %s like the core does', (file) => {
        cases[file].forEach(({ input, expected }) => {
            expect(JSON.parse(stateNormalize(file, JSON.stringify(input)))).toEqual(expected)
        })
    })

    test.each(actions)('$name like the core does', ({ file, document, action, expected }) => {
        const next = stateApply(file, JSON.stringify(document), JSON.stringify(action))

        expect(next && JSON.parse(next)).toEqual(expected)
    })
})
