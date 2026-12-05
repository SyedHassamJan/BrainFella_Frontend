import { z } from 'zod'

export const signupSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .min(2, 'Name must be at least 2 characters'),
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Please enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  role: z.enum(['PATIENT', 'THERAPIST', 'GUARDIAN']),
  /** Only for guardians: the code from the person who invited them. */
  inviteCode: z.string().optional(),
  acceptTerms: z
    .boolean()
    .refine((val) => val === true, 'You must accept the terms'),
}).refine(
  (data) => data.password === data.confirmPassword,
  {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  }
).refine(
  (data) => data.role !== 'GUARDIAN' || (data.inviteCode ?? '').replace(/[\s-]/g, '').length >= 6,
  {
    message: 'Enter the invite code you were given',
    path: ['inviteCode'],
  }
)

export type SignupFormValues = z.infer<typeof signupSchema>
