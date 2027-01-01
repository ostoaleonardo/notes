import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { RenameLinksDialog } from '@/shared/components/rename-links-dialog'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { useRepositorySettings } from '@/shared/hooks/use-repository-settings'
import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { registerLinkUpdatePrompt } from '@/shared/utils/link-update-channel'

export const LinkUpdatePromptHost = () => {
    const { t } = useTranslation()
    const { settings, updateSettings } = useRepositorySettings()
    const alwaysRef = useLatestRef(settings.alwaysUpdateLinks)
    const [pending, setPending] = useState(null)

    useEffect(() => registerLinkUpdatePrompt({
        confirm: (count) => (
            alwaysRef.current
                ? Promise.resolve(true)
                : new Promise((resolve) => {
                    setPending({ count, resolve })
                })
        ),
        reportFailure: (paths) => showSnackbar(
            t('message.wiki_links.files.failed', { names: paths.join(', ') })
        )
    }), [t, alwaysRef])

    const answer = (update) => {
        pending?.resolve(update)
        setPending(null)
    }

    const onConfirmAlways = () => {
        updateSettings({ alwaysUpdateLinks: true })
        answer(true)
    }

    return (
        <RenameLinksDialog
            visible={!!pending}
            linksCount={pending?.count ?? 0}
            messageKey='message.wiki_links.files.message'
            onDismiss={() => answer(false)}
            onConfirmOnce={() => answer(true)}
            onConfirmAlways={onConfirmAlways}
        />
    )
}
