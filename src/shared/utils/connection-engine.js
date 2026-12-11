import { createConnectionQueries } from '@/shared/utils/connection-queries'
import { repositoryEngine } from '@/shared/utils/repository-engine'

export const connectionQueries = createConnectionQueries(repositoryEngine)
