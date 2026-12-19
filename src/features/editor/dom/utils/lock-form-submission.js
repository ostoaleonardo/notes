import { CSP_HTTP_EQUIV, FORM_LOCK_POLICY } from '../constants/content-security-policy'

export const lockFormSubmission = () => {
    const meta = document.createElement('meta')

    meta.httpEquiv = CSP_HTTP_EQUIV
    meta.content = FORM_LOCK_POLICY
    document.head.appendChild(meta)

    return () => meta.remove()
}
