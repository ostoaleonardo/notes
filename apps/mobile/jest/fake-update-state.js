const { stateApply, stateNormalize } = require('./core-state')

const updateState = async (storage, repositoryId, name, action) => {
    const written = storage.writeState.mock.calls.findLast(
        ([id, file]) => id === repositoryId && file === name
    )
    const data = written ? written[2] : await storage.readState(repositoryId, name, null)
    const current = JSON.stringify(data ?? null)
    const next = stateApply(name, current, JSON.stringify(action))

    if (next !== null) await storage.writeState(repositoryId, name, JSON.parse(next))

    return JSON.parse(next ?? stateNormalize(name, current))
}

module.exports = { updateState }
