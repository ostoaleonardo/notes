import { useStableBy } from './use-stable-by'
import { sameList } from '@/shared/utils/same-list'

export const useStableList = (list) => useStableBy(list, sameList)
