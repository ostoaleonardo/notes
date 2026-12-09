import { linkIndex } from '@/shared/utils/link-index'

export const resolveLinkTargets = async (targets, { notes, repositoryId }) => {
    const links = await linkIndex.resolveLinks(targets, notes, repositoryId)

    return Object.fromEntries(targets.map((target) => [target, !!links.get(target).note]))
}

export const resolveLinkDetails = async (targets, { notes, repositoryId, selfPath }) => {
    const links = await linkIndex.resolveLinks(targets, notes, repositoryId, selfPath)

    return Object.fromEntries(targets.map((target) => {
        const { note, target: linked, anchor } = links.get(target)

        return [target, { path: note ? note.path : null, target: linked, anchor }]
    }))
}

export const resolveBlockTarget = async (target, { notes, repositoryId }) => {
    const links = await linkIndex.resolveLinks([target], notes, repositoryId)

    return links.get(target).note?.path || null
}
