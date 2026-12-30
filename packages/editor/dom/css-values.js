import { fillTemplate } from '@notes/shared/utils/fill-template'

import { BORDER_TEMPLATE } from '@notes/shared/constants/css-templates'

export const buildBorder = (color) => fillTemplate(BORDER_TEMPLATE, { color })
