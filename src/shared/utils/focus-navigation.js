export const paginate = (items, page, size) => {
    const pages = Math.max(1, Math.ceil(items.length / size))
    const current = Math.min(Math.max(page, 0), pages - 1)

    return { items: items.slice(current * size, (current + 1) * size), page: current, pages }
}

export const layoutFocusRing = ({
    width,
    height,
    count,
    nodeWidth,
    nodeHeight,
    reserve,
    margin,
    maxAspect
}) => {
    const centerX = width / 2
    const centerY = (height - reserve) / 2
    const radiusX = Math.max(0, (width - nodeWidth) / 2 - margin)
    const fitY = Math.max(0, (height - reserve - nodeHeight) / 2 - margin)
    const radiusY = Math.min(fitY, radiusX * maxAspect)

    return {
        center: { x: centerX, y: centerY },
        positions: Array.from({ length: count }, (_, index) => {
            const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count

            return {
                x: centerX + radiusX * Math.cos(angle),
                y: centerY + radiusY * Math.sin(angle)
            }
        })
    }
}
