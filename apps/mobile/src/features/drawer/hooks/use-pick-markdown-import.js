import { pickImportFile } from '@/shared/utils/import-source'
import { useImportMarkdown } from '@/shared/hooks/use-import-markdown'
import { useSingleFlight } from '@/shared/hooks/use-single-flight'

export const usePickMarkdownImport = (folderPath) => {
    const { importFile } = useImportMarkdown()

    return useSingleFlight(async () => {
        const asset = await pickImportFile()
        if (!asset) return

        importFile(asset.uri, asset.name, folderPath)
    })
}
