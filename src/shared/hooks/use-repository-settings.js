import { useContext } from 'react'

import { RepositorySettingsContext } from '@/shared/context/repository-settings-context'

export const useRepositorySettings = () => useContext(RepositorySettingsContext)
