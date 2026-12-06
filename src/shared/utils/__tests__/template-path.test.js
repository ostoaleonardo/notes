import {
    flattenTemplateTree,
    isTemplatePath,
    joinTemplatePath,
    splitTemplatePath,
    templateFilenameOf,
    templateFolderPath,
    toTemplatePath
} from '../template-path'

describe('template path', () => {
    test('builds the version folder path without a trailing slash', () => {
        expect(templateFolderPath('goals.md')).toBe('templates')
        expect(templateFolderPath('work/goals.md')).toBe('templates/work')
    })

    test('joins a folder and a name', () => {
        expect(joinTemplatePath('a/b', 'x.md')).toBe('a/b/x.md')
        expect(joinTemplatePath('', 'x.md')).toBe('x.md')
    })

    test('splits a path into folder and file name', () => {
        expect(splitTemplatePath('a/b/x.md')).toEqual({ dir: 'a/b', base: 'x.md' })
        expect(splitTemplatePath('x.md')).toEqual({ dir: '', base: 'x.md' })
    })
})

describe('template location in the repository', () => {
    test('places a template filename under the templates folder', () => {
        expect(toTemplatePath('work/Plan.md')).toBe('templates/work/Plan.md')
    })

    test('recognizes a path inside the templates folder', () => {
        expect(isTemplatePath('templates/Plan.md')).toBe(true)
        expect(isTemplatePath('Work/Plan.md')).toBe(false)
        expect(isTemplatePath('templates.md')).toBe(false)
    })

    test('gets the template filename back from its path', () => {
        expect(templateFilenameOf('templates/work/Plan.md')).toBe('work/Plan.md')
    })
})

describe('flatten template tree', () => {
    const templates = [
        { filename: 'Z.md', name: 'Z', folder: '' },
        { filename: 'A.md', name: 'A', folder: '' },
        { filename: 'work/Plan.md', name: 'Plan', folder: 'work' },
        { filename: 'work/q1/Goals.md', name: 'Goals', folder: 'work/q1' }
    ]
    const folders = ['work', 'work/q1', 'empty']

    test('lists own templates before subfolders, sorted, with nested depth', () => {
        const rows = flattenTemplateTree(templates, folders, new Set())

        expect(rows.map((row) => [row.type, row.id, row.depth])).toEqual([
            ['template', 'templates/A.md', 0],
            ['template', 'templates/Z.md', 0],
            ['folder', 'template-folder:empty', 0],
            ['folder', 'template-folder:work', 0],
            ['template', 'templates/work/Plan.md', 1],
            ['folder', 'template-folder:work/q1', 1],
            ['template', 'templates/work/q1/Goals.md', 2]
        ])
    })

    test('hides the contents of collapsed folders', () => {
        const rows = flattenTemplateTree(templates, folders, new Set(['template-folder:work']))

        expect(rows.map((row) => row.id)).toEqual([
            'templates/A.md',
            'templates/Z.md',
            'template-folder:empty',
            'template-folder:work'
        ])
        expect(rows.find((row) => row.id === 'template-folder:work').isCollapsed).toBe(true)
    })
})
