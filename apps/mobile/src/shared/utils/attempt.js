import { logError } from '@notes/shared/utils/log-error'

const NOTHING_EXPECTED = () => false

export const attempt = async (task, { log, expected = NOTHING_EXPECTED } = {}) => {
    try {
        return { value: await task() }
    } catch (error) {
        if (log && !expected(error)) logError(log, error)
        return { error }
    }
}
