import { useTranslation } from 'react-i18next'
import { Directory, File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import * as Print from 'expo-print'

import { useNotes } from '@/shared/hooks/use-notes'
import { useFolders } from '@/shared/hooks/use-folders'
import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { linkIndex } from '@/shared/utils/link-index'
import { useFileFinder } from './use-file-finder'
import { useDomFonts } from './use-dom-fonts'
import { useHeadingFont } from '@/shared/hooks/use-heading-font'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'
import { buildFileContent } from '@/shared/utils/note-operations'
import { getExportMarkdown, getNoteAsHtml } from '@/features/editor/native/utils/export-html'
import { loadExportImages } from '@/features/editor/native/utils/export-images'
import { extractLocalUrls } from '@notes/editor/shared/utils/local-images'
import { resolveUrl } from '@/features/editor/native/utils/resolve-url'
import { pickExportFonts } from '@/features/editor/native/utils/export-fonts'
import { getUniqueFilename } from '@/shared/utils/note-filename'

import {
    EXPORT_FORMATS,
    EXPORT_MIME_TYPES,
    EXPORT_EXTENSIONS,
    EXPORT_LOCAL_IMAGE_URL_PATTERN
} from '@/features/editor/native/constants/export'
import { logError } from '@notes/shared/utils/log-error'
import { noteBodies } from '@/shared/utils/note-body'

import { PICKER_ERROR_CODES } from '@/shared/constants/picker-errors'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export function useFiles() {
    const { t } = useTranslation()
    const { getNote, notes } = useNotes()
    const { activeRepository } = useFolders()
    const findFiles = useFileFinder()
    const { localizeImages } = useFileStorage()
    const { fontKey, fontFamily: headingFont } = useHeadingFont()
    const domFonts = useDomFonts()

    const buildHtml = async (note) => {
        const body = await noteBodies.get(note)
        const sources = await linkIndex.collectEmbeds(body, notes, activeRepository.id, note.path)

        const loaded = await loadExportImages({
            notes: [{ path: note.path, text: body }, ...sources.values()],
            findFiles,
            localizeImages: (notePath, text) => localizeImages(activeRepository.id, notePath, text),
            resolveUrl
        })

        const context = {
            sources: new Map([...sources].map(([target, source]) => (
                [target, { ...source, text: loaded.get(source.path).text }]
            ))),
            body: loaded.get(note.path).text,
            getMediaUrl: (name, notePath) => loaded.get(notePath)?.images.get(name)
        }
        const localUrls = new Set([
            ...[...loaded.values()].flatMap(({ uris }) => uris),
            ...extractLocalUrls(getExportMarkdown(note, context))
                .filter((url) => EXPORT_LOCAL_IMAGE_URL_PATTERN.test(url))
        ])
        const imageUrls = new Map(await Promise.all(
            [...localUrls].map(async (url) => [url, await resolveUrl(url)])
        ))

        return getNoteAsHtml(note, { ...context, imageUrls, headingFont, fonts: pickExportFonts(domFonts, fontKey) })
    }

    const getFileData = async (note, format) => {
        if (format === EXPORT_FORMATS.PDF) {
            const { uri } = await Print.printToFileAsync({ html: await buildHtml(note) })
            return new File(uri).bytes()
        }

        if (format === EXPORT_FORMATS.HTML) {
            return buildHtml(note)
        }

        return buildFileContent(note, await noteBodies.get(note))
    }

    const resolveExportFilename = (directory, note, format) => {
        const existingNames = directory.list()
            .filter((entry) => entry instanceof File)
            .map((entry) => entry.name)

        return getUniqueFilename(existingNames, note.title, null, `.${EXPORT_EXTENSIONS[format]}`)
    }

    const exportFile = async (id, format = EXPORT_FORMATS.MARKDOWN) => {
        const note = getNote(id)

        try {
            const directory = await Directory.pickDirectoryAsync()
            const fileData = await getFileData(note, format)
            const fileName = resolveExportFilename(directory, note, format)

            const file = directory.createFile(fileName, EXPORT_MIME_TYPES[format])
            file.write(fileData)

            showSnackbar(t('message.notes.exported'))
        } catch (error) {
            if (error.code === PICKER_ERROR_CODES.CANCELLED) return

            logError(LOG_MESSAGES.ERROR_SHARING_NOTE, error)
            showSnackbar(t('message.notes.export_failed'))
        }
    }

    const shareFile = async (id, format = EXPORT_FORMATS.MARKDOWN) => {
        const note = getNote(id)

        try {
            const fileData = await getFileData(note, format)
            const fileName = resolveExportFilename(Paths.cache, note, format)

            const file = Paths.cache.createFile(fileName, EXPORT_MIME_TYPES[format])
            file.write(fileData)

            await Sharing.shareAsync(file.uri, { mimeType: EXPORT_MIME_TYPES[format] })
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_SHARING_NOTE, error)
            showSnackbar(t('message.notes.share_failed'))
        }
    }

    return { exportFile, shareFile }
}
