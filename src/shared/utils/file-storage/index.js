import * as entries from './entries'
import * as notes from './notes'
import * as folders from './folders'
import * as versions from './versions'
import * as state from './state'
import * as nativeIndex from './native-index'

export const fileStorage = {
    ...entries,
    ...notes,
    ...folders,
    ...versions,
    ...state,
    ...nativeIndex
}
