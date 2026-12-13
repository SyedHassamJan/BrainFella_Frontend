import { z } from 'zod'

/** Same password rules as sign-up (signupSchema). */
export const resetPasswordSchema = z
  .object({
    code: z.string().trim().regex(/^\d{6}$/, 'The code is the 6 digits from the email'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters')
      .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Must contain at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
