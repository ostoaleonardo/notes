import { getAttachmentIndex, getAttachmentListing, invalidateMediaIndex } from '../media-index'

const buildScan = () => jest.fn(async (uri) => ({ files: [{ filename: 'photo.png', uri: `${uri}/photo.png`, folder: '' }] }))

describe('media index', () => {
    beforeEach(() => invalidateMediaIndex())

    test('scans the folder only once while it is cached', async () => {
        const scan = buildScan()

        await getAttachmentListing('root', scan)
        const listing = await getAttachmentListing('root', scan)

        expect(scan).toHaveBeenCalledTimes(1)
        expect(listing.files[0].uri).toBe('root/photo.png')
    })

    test('shares one scan between calls made while it is running', async () => {
        const scan = buildScan()

        await Promise.all([getAttachmentListing('root', scan), getAttachmentListing('root', scan)])

        expect(scan).toHaveBeenCalledTimes(1)
    })

    test('scans again after the index is invalidated', async () => {
        const scan = buildScan()

        await getAttachmentListing('root', scan)
        invalidateMediaIndex()
        await getAttachmentListing('root', scan)

        expect(scan).toHaveBeenCalledTimes(2)
    })

    test('scans again when the folder root changes', async () => {
        const scan = buildScan()

        await getAttachmentListing('root', scan)
        await getAttachmentListing('other', scan)

        expect(scan).toHaveBeenCalledTimes(2)
    })

    test('refreshes the resolution index apart from the listing', async () => {
        const scan = buildScan()
        const refresh = jest.fn(async () => { })

        await getAttachmentListing('root', scan)
        await getAttachmentIndex('root', refresh)
        await getAttachmentIndex('root', refresh)

        expect(scan).toHaveBeenCalledTimes(1)
        expect(refresh).toHaveBeenCalledTimes(1)
    })
})
