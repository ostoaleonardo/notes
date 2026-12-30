import {
    extractProperties,
    normalizeTags,
    parseFrontmatter,
    readFrontmatterTags
} from '../frontmatter'

describe('parse frontmatter', () => {
    test('extracts tags and dates from a leading frontmatter block', () => {
        const content = '---\ntags:\n  - one\n  - two\n'
            + 'createdAt: 100\nupdatedAt: 200\n---\n\nHello world'

        const { frontmatter, body, error, hasBlock } = parseFrontmatter(content)

        expect(frontmatter).toEqual({ tags: ['one', 'two'], createdAt: 100, updatedAt: 200 })
        expect(body).toBe('Hello world')
        expect(error).toBe(false)
        expect(hasBlock).toBe(true)
    })

    test('accepts tags written as an inline flow list', () => {
        const content = '---\ntags: [one, two]\n---\n\nHello world'

        const { frontmatter, error } = parseFrontmatter(content)

        expect(frontmatter.tags).toEqual(['one', 'two'])
        expect(error).toBe(false)
    })

    test('returns the content unchanged when there is no frontmatter block', () => {
        const content = 'Just a note with no frontmatter'

        const { frontmatter, body, error, hasBlock } = parseFrontmatter(content)

        expect(frontmatter).toEqual({})
        expect(body).toBe(content)
        expect(error).toBe(false)
        expect(hasBlock).toBe(false)
    })

    test('strips an empty frontmatter block', () => {
        const content = '---\n\n---\n\nBody text'

        const { frontmatter, body, error, hasBlock } = parseFrontmatter(content)

        expect(frontmatter).toEqual({})
        expect(body).toBe('Body text')
        expect(error).toBe(false)
        expect(hasBlock).toBe(true)
    })

    test('accepts a closing fence at the end of the file without a trailing newline', () => {
        const { frontmatter, body, hasBlock } = parseFrontmatter('---\ntags: [one]\n---')

        expect(frontmatter.tags).toEqual(['one'])
        expect(body).toBe('')
        expect(hasBlock).toBe(true)
    })

    test('does not close the block on a fence followed by other characters', () => {
        const content = '---\ntags: [one]\n---x\n'

        expect(parseFrontmatter(content).hasBlock).toBe(false)
    })

    test('treats two adjacent dash fences as having no frontmatter block', () => {
        const content = '---\n---\n\nBody text'

        const { frontmatter, body, error, hasBlock } = parseFrontmatter(content)

        expect(frontmatter).toEqual({})
        expect(body).toBe(content)
        expect(error).toBe(false)
        expect(hasBlock).toBe(false)
    })

    test('treats a leading horizontal rule followed by prose as an invalid block', () => {
        const content = '---\njust some prose\nmore text\n---\n\nRest of the note'

        const { frontmatter, body, error, hasBlock } = parseFrontmatter(content)

        expect(frontmatter).toEqual({})
        expect(body).toBe('Rest of the note')
        expect(error).toBe(true)
        expect(hasBlock).toBe(true)
    })

    test('flags invalid yaml in the frontmatter as an error and keeps the raw text', () => {
        const content = '---\ntags: [unterminated\n---\n\nBody text'

        const { frontmatter, body, error, hasBlock, rawFrontmatter } = parseFrontmatter(content)

        expect(frontmatter).toEqual({})
        expect(body).toBe('Body text')
        expect(error).toBe(true)
        expect(hasBlock).toBe(true)
        expect(rawFrontmatter).toBe('tags: [unterminated')
    })

    test('flags a frontmatter block that does not resolve to an object as an error', () => {
        const content = '---\njust a plain string\n---\n\nBody text'

        const { error } = parseFrontmatter(content)

        expect(error).toBe(true)
    })
})


describe('normalize tags', () => {
    test('keeps a list of tags as is', () => {
        expect(normalizeTags(['one', 'two'])).toEqual(['one', 'two'])
    })

    test('splits a string on commas and spaces', () => {
        expect(normalizeTags('one, two  three')).toEqual(['one', 'two', 'three'])
    })

    test('strips leading hashes and duplicates', () => {
        expect(normalizeTags(['#one', 'one', ' two '])).toEqual(['one', 'two'])
    })

    test('drops tags made only of digits', () => {
        expect(normalizeTags([2024, '2024', 'y2024'])).toEqual(['y2024'])
    })

    test('joins words with hyphens and removes invalid characters', () => {
        expect(normalizeTags(['my tag!', 'a/b/', 'x,y'])).toEqual(['my-tag', 'a/b', 'xy'])
    })

    test('drops entries that are not strings or numbers', () => {
        expect(normalizeTags(['one', { aliases: ['foo'] }, ['nested'], null])).toEqual(['one'])
    })

    test('returns an empty list for missing or unsupported values', () => {
        expect(normalizeTags(undefined)).toEqual([])
        expect(normalizeTags({ a: 1 })).toEqual([])
    })
})

describe('read frontmatter tags', () => {
    test('reads the tags key as a list or a string', () => {
        expect(readFrontmatterTags({ tags: ['one', 'two'] })).toEqual(['one', 'two'])
        expect(readFrontmatterTags({ tags: 'one, two' })).toEqual(['one', 'two'])
    })

    test('reads the singular tag key too', () => {
        expect(readFrontmatterTags({ tag: 'one' })).toEqual(['one'])
    })

    test('merges both keys without duplicates', () => {
        expect(readFrontmatterTags({ tags: ['One'], tag: 'one two' })).toEqual(['One', 'two'])
    })

    test('returns an empty list when no key is present', () => {
        expect(readFrontmatterTags({})).toEqual([])
    })
})

describe('note properties', () => {
    test('extracts every key except tags', () => {
        const frontmatter = { tags: ['a'], aliases: ['Alias'], cssclasses: 'wide' }

        expect(extractProperties(frontmatter)).toEqual({ aliases: ['Alias'], cssclasses: 'wide' })
    })
})
