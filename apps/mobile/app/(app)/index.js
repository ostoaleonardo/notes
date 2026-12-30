import { Redirect } from 'expo-router'

import { useNavigationState } from '@/shared/context/navigation-readiness-context'

import { ROUTES } from '@/shared/constants/routes'
import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

export default function App() {
    const { phase } = useNavigationState()

    if (phase !== NAVIGATION_PHASES.READY) return <Redirect href={ROUTES.REPOSITORY_GATE} />
    return <Redirect href={ROUTES.HOME} />
}
