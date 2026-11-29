import { useRef } from 'react'

import { sameList } from '@/shared/utils/same-list'

export const useStableList = (list) => {
    const ref = useRef(list)

    if (ref.current !== list && !sameList(ref.current, list)) ref.current = list

    return ref.current
}
