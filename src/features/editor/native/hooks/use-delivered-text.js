import { useState } from 'react'

export const useDeliveredText = ({ text, needed, scope }) => {
    const [latch, setLatch] = useState({ scope, delivered: needed })
    const delivered = needed || (latch.scope === scope && latch.delivered)

    if (latch.scope !== scope || latch.delivered !== delivered) setLatch({ scope, delivered })

    return delivered ? text : ''
}
