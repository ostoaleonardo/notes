import { READ_OUT_OF_SYNC_MESSAGE } from '../../shared/constants/read-text'

export const readTextRanges = (text, ranges, length) => {
    if (text.length !== length) throw new Error(READ_OUT_OF_SYNC_MESSAGE)

    return ranges.map(([from, to]) => text.slice(from, to))
}
