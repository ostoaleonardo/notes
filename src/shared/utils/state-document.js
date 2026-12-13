import { repositoryEngine } from '@/shared/utils/repository-engine'

const identity = (value) => value

export const stateCodec = (file) => ({
    parse: (data) => JSON.parse(repositoryEngine.stateNormalize(file, JSON.stringify(data))),
    serialize: identity
})

export const applyStateAction = (file, document, action) => {
    const next = repositoryEngine.stateApply(
        file,
        JSON.stringify(document),
        JSON.stringify(action)
    )

    return next === null ? document : JSON.parse(next)
}
