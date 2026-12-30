import { buildOutline } from '@/shared/utils/headings'

export const loadOutline = async (listHeadings, content) => (
    buildOutline(await listHeadings(content || ''))
)
