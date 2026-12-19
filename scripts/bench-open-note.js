const { execFileSync, spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const PACKAGE = process.env.PACKAGE || 'com.monospace.notes'
const DEVICE = process.env.DEVICE
const VAULT = process.env.VAULT
const SIZES_KB = (process.env.SIZES_KB || '500,1000,2000,3000,4900').split(',').map(Number)
const TIMEOUT_SECONDS = Number(process.env.TIMEOUT || 150)
const CONTENT = process.env.CONTENT || 'plain'
const NAME_PREFIX = 'Aaa'
const BYTES_PER_KB = 1000
const BYTES_PER_PIXEL = 4
const RAW_HEADER_SIZES = [12, 16]
const BRIGHT_PIXEL = 140
const FIRST_FRAME_MS = 1000
const LAUNCH_WAIT_MS = 12000
const DRAWER_WAIT_MS = 12000
const POLL_MS = 250
const RETRY_AFTER_MS = 15000
const RETRY_DRAWER_WAIT_MS = 3000
const TEXT_ROWS_MIN = 0.4
const PROBE_ROWS = 300
const PROBE_COLUMN_STEP = 2
const REGION = { top: 0.25, bottom: 0.85 }
const TAP = {
    drawer: { x: 0.067, y: 0.093 },
    firstNote: { x: 0.317, y: 0.135 },
    secondNote: { x: 0.317, y: 0.179 }
}
const FILLER_LINE = 'linea de prueba con texto repetido'
const END_MARKER = 'FIN_MARKER'
const SECTION_NOTES = 1000
const SECTION_LINES = [
    '## Section {i}',
    '',
    'Paragraph with **bold**, *italic*, `code`, ==highlight== and a [link](https://example.com/{i}).',
    'See [[Note {j}]] and [[Note {k}|alias]] for #topic{m} context. Project Alpha mention.',
    '',
    '- [ ] task {i}',
    '- [x] done {i}',
    '- item with $x^2$ math[^{i}]',
    '',
    '> quote {i}',
    '',
    '```js',
    'const value{i} = {i}',
    '```',
    '',
    '| a | b |',
    '| - | - |',
    '| {i} | {j} |',
    '',
    '[^{i}]: footnote {i}',
    ''
].join('\n')

const adbArgs = (args) => (DEVICE ? ['-s', DEVICE, ...args] : args)
const adb = (...args) => execFileSync('adb', adbArgs(args), { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const shell = (command) => adb('shell', command)
const sleep = (ms) => new Promise((resolve) => {
    setTimeout(resolve, ms)
})

const screen = () => {
    const raw = spawnSync('adb', adbArgs(['exec-out', 'screencap']), { maxBuffer: 256 * 1024 * 1024 }).stdout
    const width = raw.readUInt32LE(0)
    const height = raw.readUInt32LE(4)
    const header = RAW_HEADER_SIZES.find((size) => raw.length - size === width * height * BYTES_PER_PIXEL)

    return { raw, width, height, header }
}

const textRows = ({ raw, width, height, header }) => {
    const top = Math.floor(height * REGION.top)
    const bottom = Math.floor(height * REGION.bottom)
    let rows = 0

    for (let row = 0; row < PROBE_ROWS; row++) {
        const y = top + Math.floor((row / PROBE_ROWS) * (bottom - top))
        let bright = false

        for (let x = 0; x < width && !bright; x += PROBE_COLUMN_STEP) {
            const offset = header + (y * width + x) * BYTES_PER_PIXEL
            bright = raw[offset] > BRIGHT_PIXEL
        }

        if (bright) rows += 1
    }

    return rows / PROBE_ROWS
}

const tap = (point, size) => shell(`input tap ${Math.round(point.x * size.width)} ${Math.round(point.y * size.height)}`)

const markdownBody = (bytes) => {
    const parts = []
    let length = 0

    for (let i = 0; length < bytes; i++) {
        const section = SECTION_LINES
            .replaceAll('{i}', i)
            .replaceAll('{j}', (i * 7) % SECTION_NOTES)
            .replaceAll('{k}', (i * 13) % SECTION_NOTES)
            .replaceAll('{m}', i % 20)
        parts.push(section)
        length += section.length + 1
    }

    return `${parts.join('\n')}\n${END_MARKER}\n`
}

const pushMarkdown = (name, kb) => {
    const file = path.join(os.tmpdir(), `${name}.md`)
    fs.writeFileSync(file, markdownBody(kb * BYTES_PER_KB))
    adb('push', file, `${VAULT}/${name}.md`)
    fs.unlinkSync(file)
}

const writeNote = (name, kb) => {
    if (CONTENT === 'markdown') return pushMarkdown(name, kb)

    return shell(`(yes "${FILLER_LINE}" | head -c ${kb * BYTES_PER_KB}; printf "\\n${END_MARKER}\\n") > ${VAULT}/${name}.md`)
}

const measure = async (kb) => {
    const name = `${NAME_PREFIX}${kb}`
    writeNote(name, kb)
    shell(`am force-stop ${PACKAGE}`)
    await sleep(1000)
    shell(`monkey -p ${PACKAGE} -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1`)
    await sleep(LAUNCH_WAIT_MS)

    const size = screen()
    tap(TAP.drawer, size)
    await sleep(DRAWER_WAIT_MS)

    let start = Date.now()
    let retried = false
    tap(TAP.firstNote, size)

    let visibleAt = null
    while (Date.now() - start < TIMEOUT_SECONDS * 1000 && visibleAt === null) {
        const elapsed = Date.now() - start

        if (elapsed > FIRST_FRAME_MS && textRows(screen()) > TEXT_ROWS_MIN) {
            visibleAt = elapsed
        } else if (!retried && elapsed > RETRY_AFTER_MS) {
            retried = true
            tap(TAP.drawer, size)
            await sleep(RETRY_DRAWER_WAIT_MS)
            tap(TAP.secondNote, size)
            await sleep(RETRY_DRAWER_WAIT_MS)
            tap(TAP.drawer, size)
            await sleep(RETRY_DRAWER_WAIT_MS)
            start = Date.now()
            tap(TAP.firstNote, size)
        } else {
            await sleep(POLL_MS)
        }
    }

    const pss = shell(`dumpsys meminfo ${PACKAGE} | grep "TOTAL PSS"`).trim().split(/\s+/)[2]
    const web = shell('dumpsys meminfo | grep -i sandboxed_process | head -1').trim().split(':')[0]
    shell(`rm -f ${VAULT}/${name}.md`)

    return { kb, seconds: visibleAt === null ? null : visibleAt / 1000, pssKb: pss, webview: web }
}

const main = async () => {
    if (!VAULT) throw new Error('VAULT is required: the device folder of the repository open in the app')

    const rows = []
    for (const kb of SIZES_KB) rows.push(await measure(kb))
    shell(`am force-stop ${PACKAGE}`)

    for (const row of rows) {
        const shown = row.seconds === null ? `no text after ${TIMEOUT_SECONDS} s` : `${row.seconds.toFixed(1)} s`
        console.log(`${String(row.kb).padStart(5)} KB  ${shown}  app ${row.pssKb} KB  webview ${row.webview}`)
    }
}

main()
