const fs = require('fs')
const path = require('path')

const babel = require('@babel/core')
const compiler = require('babel-plugin-react-compiler')

const ROOT = path.join(__dirname, '..')
const SOURCE_DIRS = ['src', 'app', '../../packages/editor', '../../packages/shared']
const SKIPPED_DIRS = ['__tests__', 'dom-tests', '__perf__', '__fixtures__', 'node_modules']
const COMPILER_OPTIONS = { target: '19', panicThreshold: 'none' }
const FAILED_EVENTS = ['CompileError', 'PipelineError']

const listFiles = (directory) => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name)

    if (entry.isDirectory()) return SKIPPED_DIRS.includes(entry.name) ? [] : listFiles(entryPath)

    return entry.name.endsWith('.js') ? [entryPath] : []
})

const failures = []
let compiled = 0

const logEvent = (filename, event) => {
    if (event.kind === 'CompileSuccess') compiled += 1
    if (!FAILED_EVENTS.includes(event.kind)) return

    const line = event.fnLoc?.start?.line ?? '?'
    const reason = event.detail?.reason || event.detail?.options?.reason || event.data || event.kind

    failures.push(`${path.relative(ROOT, filename)}:${line} ${reason}`)
}

SOURCE_DIRS.flatMap((directory) => listFiles(path.join(ROOT, directory))).forEach((filename) => {
    babel.transformSync(fs.readFileSync(filename, 'utf8'), {
        filename,
        babelrc: false,
        configFile: false,
        parserOpts: { plugins: ['jsx'] },
        plugins: [[compiler, { ...COMPILER_OPTIONS, logger: { logEvent } }]]
    })
})

console.log(`react compiler: ${compiled} compiled, ${failures.length} skipped`)
failures.forEach((failure) => console.log(failure))

if (failures.length) process.exitCode = 1
