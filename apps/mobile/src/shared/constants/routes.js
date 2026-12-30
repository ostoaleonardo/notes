export const ROUTES = {
    ROOT: '/',
    HOME: '/home',
    REPOSITORY_GATE: '/repository-gate',
    REPOSITORIES: '/repositories',
    IMAGE_VIEWER: '/image-viewer',
    VERSION_HISTORY: '/version-history',
    ADD_NOTE: '/notes/new',
    DAILY_NOTE: '/notes/daily',
    EDIT_NOTE: '/notes/',
    EDIT_TEMPLATE: '/templates/',
    SETTINGS: '/settings',
    CONNECTIONS: '/connections',
    CONNECTIONS_PENDING: '/connections/pending'
}

export const STARTUP_REDIRECT_ROUTES = [ROUTES.ROOT, ROUTES.REPOSITORY_GATE]
