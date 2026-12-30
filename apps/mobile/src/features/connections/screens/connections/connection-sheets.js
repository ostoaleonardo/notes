import { memo } from 'react'

import { CreateNoteDialog } from './create-note-dialog'
import { OriginSheet } from './origin-sheet'
import { RelationsSheet } from './relations-sheet'

export const ConnectionSheets = memo(({
    session,
    entity,
    primary,
    onViewTree,
    onSelectOrigin
}) => {
    const { source, missingNote, relationsSheet, originSheet } = session

    return (
        <>
            <RelationsSheet
                sheet={relationsSheet}
                entity={entity}
                source={source}
                primary={primary}
                onViewTree={onViewTree}
            />

            <OriginSheet
                sheet={originSheet}
                source={source}
                onSelect={onSelectOrigin}
            />

            <CreateNoteDialog missingNote={missingNote} />
        </>
    )
})
