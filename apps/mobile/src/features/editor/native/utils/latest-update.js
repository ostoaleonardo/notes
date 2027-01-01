export const getLatestUpdate = (notes, excludedPath) => (
    notes.reduce((latest, { path, updatedAt }) => (
        path !== excludedPath && updatedAt > latest ? updatedAt : latest
    ), 0)
)
