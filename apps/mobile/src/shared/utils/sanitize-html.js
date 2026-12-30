import DOMPurify from 'dompurify'

import { SANITIZE_OPTIONS } from '@/shared/constants/html-sanitize'

export const sanitizeHtml = (html) => DOMPurify.sanitize(html, SANITIZE_OPTIONS)
