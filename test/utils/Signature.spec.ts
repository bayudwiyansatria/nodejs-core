/**
 * Utilities
 */
import { Signature } from '@/index'

describe('Signature', () => {
  const signature = new Signature()
  const secret = 'shared-secret'
  const scope = 'password-reset'
  const value = 'user-42'

  it('verifies a token against the inputs that produced it', async () => {
    const token = await signature.sign(secret, scope, value)

    const verified = await signature.verify(secret, scope, value, token)

    expect(verified).toBe(true)
  })

  it('rejects a token issued under a different secret', async () => {
    const otherSecret = 'other-secret'
    const token = await signature.sign(otherSecret, scope, value)

    const verified = await signature.verify(secret, scope, value, token)

    expect(verified).toBe(false)
  })

  /*
   * Scope is what stops a token minted for one purpose being replayed at
   * another. If it were not part of the signed payload, a password-reset token
   * would verify as an email-confirmation token.
   */
  it('rejects a token issued for a different scope', async () => {
    const otherScope = 'email-confirm'
    const token = await signature.sign(secret, otherScope, value)

    const verified = await signature.verify(secret, scope, value, token)

    expect(verified).toBe(false)
  })

  it('rejects a token issued for a different value', async () => {
    const otherValue = 'user-43'
    const token = await signature.sign(secret, scope, otherValue)

    const verified = await signature.verify(secret, scope, value, token)

    expect(verified).toBe(false)
  })

  it('rejects a tampered token', async () => {
    const token = await signature.sign(secret, scope, value)
    const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`

    const verified = await signature.verify(secret, scope, value, tampered)

    expect(verified).toBe(false)
  })

  it('rejects an empty token', async () => {
    const token = ''

    const verified = await signature.verify(secret, scope, value, token)

    expect(verified).toBe(false)
  })

  it('rejects a token that is not valid hexadecimal', async () => {
    const token = 'not a token'

    const verified = await signature.verify(secret, scope, value, token)

    expect(verified).toBe(false)
  })

  it('is deterministic, so the same inputs always produce the same token', async () => {
    const first = await signature.sign(secret, scope, value)

    const second = await signature.sign(secret, scope, value)

    expect(first).toBe(second)
  })

  /*
   * Keys are cached by secret for the life of the isolate. A rotated secret
   * must therefore produce a new cache entry rather than reuse a stale key —
   * the case that would silently keep honouring the old secret.
   */
  it('honours a rotated secret rather than a cached key', async () => {
    const rotatedSecret = 'rotated-secret'
    const before = await signature.sign(secret, scope, value)

    const after = await signature.sign(rotatedSecret, scope, value)
    const verifiedByRotated = await signature.verify(rotatedSecret, scope, value, after)
    const verifiedByPrevious = await signature.verify(secret, scope, value, after)

    expect(after).not.toBe(before)
    expect(verifiedByRotated).toBe(true)
    expect(verifiedByPrevious).toBe(false)
  })
})
