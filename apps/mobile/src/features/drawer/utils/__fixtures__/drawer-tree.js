export const MOCK_REPOSITORY_LIST = [
    { path: '', parentPath: null },
    { path: 'child-b', parentPath: '' },
    { path: 'child-a', parentPath: '' },
    { path: 'child-a/grandchild', parentPath: 'child-a' }
]

export const MOCK_NOTES_BY_REPOSITORY = new Map([
    ['', [{ path: 'note-zebra', title: 'Zebra' }, { path: 'note-apple', title: 'Apple' }]],
    ['child-a/grandchild', [{ path: 'note-nested', title: 'Nested note' }]]
])
