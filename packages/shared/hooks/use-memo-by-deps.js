import { useState } from 'react'

const sameDeps = (a, b) => a.length === b.length && a.every((item, index) => Object.is(item, b[index]))

export const useMemoByDeps = (factory, deps) => {
    const [memo, setMemo] = useState(() => ({ deps, value: factory(deps) }))

    if (!sameDeps(memo.deps, deps)) {
        const next = { deps, value: factory(deps) }
        setMemo(next)
        return next.value
    }

    return memo.value
}
