import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { CardGrid } from './card-grid'

import { useRenderTemplate } from '@/shared/hooks/use-render-template'
import { getPreviewNote } from '@/features/editor/native/utils/preview-note'

import { TEMPLATE_CARD_PREVIEW_LINES } from '@/features/editor/native/constants/note-preview'

export const TemplatePicker = ({
    title,
    templates,
    onSelect
}) => {
    const { t } = useTranslation()
    const renderTemplate = useRenderTemplate()

    const cards = useMemo(() => templates.map((template) => ({
        id: template.filename,
        title: t(`templates.names.${template.name}`, template.name),
        preview: getPreviewNote(renderTemplate(template.content, title))
    })), [templates, title, renderTemplate, t])

    const onOpen = useCallback((card) => {
        const template = templates.find((entry) => entry.filename === card.id)
        onSelect(renderTemplate(template.content, title))
    }, [templates, title, renderTemplate, onSelect])

    return (
        <CardGrid
            cards={cards}
            onOpen={onOpen}
            previewLines={TEMPLATE_CARD_PREVIEW_LINES}
        />
    )
}
