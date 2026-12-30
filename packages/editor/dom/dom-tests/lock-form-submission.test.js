import { lockFormSubmission } from '../utils/lock-form-submission'

const policy = () => document.head.querySelector('meta[http-equiv="Content-Security-Policy"]')

describe('lock form submission', () => {
    test('adds a policy that forbids form actions', () => {
        const unlock = lockFormSubmission()

        expect(policy().content).toBe("form-action 'none'")

        unlock()
    })

    test('removes the policy when it is released', () => {
        lockFormSubmission()()

        expect(policy()).toBeNull()
    })
})
