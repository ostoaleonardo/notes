import { useContext } from 'react'

import { DrawerStateContext } from '@/shared/context/drawer-state-context'

export const useDrawerState = () => useContext(DrawerStateContext)
