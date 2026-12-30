import { MARKDOWN_ACTIONS } from '@notes/shared/constants/markdown-actions'

export const TEMPLATE_VARIABLES = [
    { key: 'date', token: '{{date}}', action: MARKDOWN_ACTIONS.INSERT_DATE },
    { key: 'time', token: '{{time}}', action: MARKDOWN_ACTIONS.INSERT_TIME },
    { key: 'title', token: '{{title}}', action: MARKDOWN_ACTIONS.INSERT_TITLE }
]
