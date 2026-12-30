import { useSetting } from '@/shared/hooks/use-setting'

import { PDF_EMBED_MODES } from '@/shared/constants/pdf-embed'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export function usePdfEmbed() {
    const [mode] = useSetting(SETTING_KEYS.PDF_EMBED)

    return mode === PDF_EMBED_MODES.EMBEDDED
}
