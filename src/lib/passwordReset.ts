import { z } from 'zod'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 300

export const FORGOT_PASSWORD_CONFIRMATION_MESSAGE =
  "If an account exists for that email address, we've sent password reset instructions."

export const ForgotPasswordSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(200),
    turnstileToken: z.string().max(4096).optional().default(''),
  })
  .strict()

export const ResetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(1, 'Reset link is invalid or has expired.')
      .max(256, 'Reset link is invalid or has expired.'),
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
      .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`),
    confirmPassword: z.string().min(1, 'Please confirm your new password.').max(PASSWORD_MAX_LENGTH),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

export function isValidResetToken(token: string | undefined | null): boolean {
  const trimmed = String(token ?? '').trim()
  if (trimmed.length < 8 || trimmed.length > 256) return false
  return /^[A-Za-z0-9._-]+$/.test(trimmed)
}

export function validateClientPasswordReset(
  password: string,
  confirmPassword: string,
): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.'
  }
  return null
}

export function mapResetPasswordError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err ?? '')
  const lower = rawMessage.toLowerCase()

  if (lower.includes('connected database')) {
    return {
      status: 503,
      message: 'Password reset requires a connected database.',
    }
  }

  if (
    lower.includes('token') ||
    lower.includes('expired') ||
    lower.includes('invalid') ||
    lower.includes('forbidden')
  ) {
    return {
      status: 400,
      message: 'This reset link is invalid or has expired. Please request a new one.',
    }
  }

  return {
    status: 400,
    message: 'Could not reset your password. Please request a new reset link and try again.',
  }
}
