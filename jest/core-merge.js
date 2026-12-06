const LINE_SEPARATOR = '\n'

const sameText = (a, b) => a.trim() === b.trim()

const hunkOf = (base, changed) => {
    const a = base.split(LINE_SEPARATOR)
    const b = changed.split(LINE_SEPARATOR)
    let prefix = 0

    while (prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) prefix++

    let suffix = 0

    while (
        suffix < a.length - prefix &&
        suffix < b.length - prefix &&
        a[a.length - 1 - suffix] === b[b.length - 1 - suffix]
    ) suffix++

    return { at: prefix, remove: a.length - prefix - suffix, insert: b.slice(prefix, b.length - suffix) }
}

const overlaps = (a, b) => a.at === b.at || (a.at < b.at + b.remove && b.at < a.at + a.remove)

const sameHunk = (a, b) => (
    a.at === b.at && a.remove === b.remove && a.insert.join(LINE_SEPARATOR) === b.insert.join(LINE_SEPARATOR)
)

export const mergeText = (base, mine, theirs) => {
    if (sameText(mine, base)) return { text: theirs, lost: false }
    if (sameText(theirs, base) || sameText(mine, theirs)) return { text: mine, lost: false }

    const left = hunkOf(base, mine)
    const right = hunkOf(base, theirs)

    if (overlaps(left, right) && !sameHunk(left, right)) return { text: mine, lost: true }

    const lines = base.split(LINE_SEPARATOR)
    const hunks = sameHunk(left, right) ? [left] : [left, right].sort((a, b) => a.at - b.at)
    const output = []
    let position = 0

    hunks.forEach((hunk) => {
        output.push(...lines.slice(position, hunk.at), ...hunk.insert)
        position = hunk.at + hunk.remove
    })

    output.push(...lines.slice(position))

    return { text: output.join(LINE_SEPARATOR), lost: false }
}

const pickChanged = (base, mine, theirs) => (
    JSON.stringify(mine) === JSON.stringify(base) ? theirs : mine
)

export const mergeNote = (base, mine, theirs) => {
    const body = mergeText(base.body, mine.body, theirs.body)

    return {
        body: body.text,
        tags: pickChanged(base.tags, mine.tags, theirs.tags),
        propertiesJson: pickChanged(base.propertiesJson, mine.propertiesJson, theirs.propertiesJson),
        rawFrontmatter: pickChanged(base.rawFrontmatter, mine.rawFrontmatter, theirs.rawFrontmatter),
        invalidFrontmatter: pickChanged(
            base.invalidFrontmatter,
            mine.invalidFrontmatter,
            theirs.invalidFrontmatter
        ),
        lostText: body.lost
    }
}
