import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ForgotPasswordSchema,
  ResetPasswordSchema,
  isValidResetToken,
  mapResetPasswordError,
  validateClientPasswordReset,
} from './passwordReset'

test('ForgotPasswordSchema normalizes email and rejects invalid emails', () => {
  const ok = ForgotPasswordSchema.safeParse({ email: '  Reader@Example.COM ' })
  assert.equal(ok.success, true)
  if (ok.success) {
    assert.equal(ok.data.email, 'reader@example.com')
    assert.equal(ok.data.turnstileToken, '')
  }

  const bad = ForgotPasswordSchema.safeParse({ email: 'not-an-email' })
  assert.equal(bad.success, false)

  const extra = ForgotPasswordSchema.safeParse({
    email: 'reader@example.com',
    unexpectedField: 'nope',
  })
  assert.equal(extra.success, false)
})

test('ResetPasswordSchema enforces matching 8+ char passwords and strict shape', () => {
  const ok = ResetPasswordSchema.safeParse({
    token: 'abc12345def67890',
    password: 'StrongPassword123',
    confirmPassword: 'StrongPassword123',
  })
  assert.equal(ok.success, true)

  const shortPw = ResetPasswordSchema.safeParse({
    token: 'abc12345def67890',
    password: 'short',
    confirmPassword: 'short',
  })
  assert.equal(shortPw.success, false)

  const mismatch = ResetPasswordSchema.safeParse({
    token: 'abc12345def67890',
    password: 'StrongPassword123',
    confirmPassword: 'DifferentPassword123',
  })
  assert.equal(mismatch.success, false)
  if (!mismatch.success) {
    assert.equal(mismatch.error.issues[0]?.message, 'Passwords do not match.')
  }
})

test('validateClientPasswordReset checks length bounds and match', () => {
  assert.equal(
    validateClientPasswordReset('1234567', '1234567'),
    'Password must be at least 8 characters.',
  )
  assert.equal(validateClientPasswordReset('12345678', '87654321'), 'Passwords do not match.')
  assert.equal(validateClientPasswordReset('ValidPass123', 'ValidPass123'), null)
})

test('isValidResetToken rejects empty, short, or unsafe token strings', () => {
  assert.equal(isValidResetToken(''), false)
  assert.equal(isValidResetToken(null), false)
  assert.equal(isValidResetToken('short'), false)
  assert.equal(isValidResetToken('bad<script>token'), false)
  assert.equal(isValidResetToken('4f9c2e8a1b7d0e6f3a2c4b5d6e7f8a90'), true)
})

test('mapResetPasswordError maps DB outage to 503 and invalid/expired token to 400', () => {
  assert.deepEqual(mapResetPasswordError(new Error('Password reset requires a connected database.')), {
    status: 503,
    message: 'Password reset requires a connected database.',
  })
  assert.deepEqual(mapResetPasswordError(new Error('Token is either invalid or has expired.')), {
    status: 400,
    message: 'This reset link is invalid or has expired. Please request a new one.',
  })
})
