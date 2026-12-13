import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'
import type { SignupFormValues } from '@/schemas/signupSchema'
import { ROUTES } from '@/constants/routes'

/**
 * Creates the account. The API emails a 6-digit code and refuses sign-in until
 * it is entered (proves the address is real and theirs), so this goes to the
 * verify page instead of signing in.
 */
export function useSignup() {
  const router = useRouter()

  return useMutation({
    mutationFn: async (values: SignupFormValues): Promise<{ email: string }> => {
      await api.post('/auth/signup', {
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
        // Recorded on the server as a consent (incl. the external AI processing stated in the agreement).
        acceptTerms: values.acceptTerms,
        ...(values.role === 'GUARDIAN' && { inviteCode: values.inviteCode?.trim() }),
      })
      return { email: values.email.trim().toLowerCase() }
    },
    onSuccess: ({ email }) => {
      router.push(`${ROUTES.VERIFY_EMAIL}?email=${encodeURIComponent(email)}`)
    },
  })
}
