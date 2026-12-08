import { ApiTokenVerifier } from '../../src/index'

import type { ApiTokenRoute } from '../../src/index'

/**
 * Platform API tokens, since 1.5.0.
 *
 * @remarks
 * Tokens are signed here with the same HS256 construction the authentication center uses, so a spec that passes means
 * a real token would pass.
 */
describe('ApiTokenVerifier', () => {
  const SECRET = 'jwt-secret-for-tests'
  const ISSUER = 'https://account.example'
  const AUDIENCE = 'example-api'
  const OPTIONS = { issuer: ISSUER, audience: AUDIENCE }

  const base64url = (bytes: Uint8Array) =>
    btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')

  /**
   * Signs an HS256 token with the given claims and header.
   */
  const sign = async (claims: Record<string, unknown>, secret = SECRET, alg = 'HS256') => {
    const encode = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)))
    const message = `${encode({ alg, typ: 'JWT' })}.${encode(claims)}`
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)))

    return `${message}.${base64url(signature)}`
  }

  const now = () => Math.floor(Date.now() / 1000)
  const claims = (overrides: Record<string, unknown> = {}) => ({
    sub: 'person-1',
    scopes: ['market:read'],
    iss: ISSUER,
    aud: AUDIENCE,
    iat: now(),
    exp: now() + 900,
    ...overrides
  })

  describe('verify', () => {
    it('answers the subject and scopes of a valid token', async () => {
      expect(await ApiTokenVerifier.verify(await sign(claims()), SECRET, OPTIONS)).toEqual({
        subject: 'person-1',
        scopes: ['market:read']
      })
    })

    it.each([
      ['an expired token', { exp: now() - 120 }],
      ['a token not valid yet', { nbf: now() + 120 }],
      ['another issuer', { iss: 'https://evil.example' }],
      ['another audience, such as a session', { aud: 'example' }],
      ['no subject', { sub: '' }],
      ['no expiry', { exp: undefined }]
    ])('refuses %s', async (_label, overrides) => {
      expect(await ApiTokenVerifier.verify(await sign(claims(overrides)), SECRET, OPTIONS)).toBeNull()
    })

    it('refuses a token signed with another secret', async () => {
      expect(await ApiTokenVerifier.verify(await sign(claims(), 'another-secret'), SECRET, OPTIONS)).toBeNull()
    })

    it('refuses a header naming another algorithm, none included', async () => {
      const none = (await sign(claims(), SECRET, 'none')).split('.').slice(0, 2).join('.') + '.'

      expect(await ApiTokenVerifier.verify(none, SECRET, OPTIONS)).toBeNull()
      expect(await ApiTokenVerifier.verify(await sign(claims(), SECRET, 'HS512'), SECRET, OPTIONS)).toBeNull()
    })

    it.each([
      ['no token', undefined],
      ['an empty token', ''],
      ['two segments', 'a.b'],
      ['segments that are not base64url JSON', 'not.a.token']
    ])('refuses %s', async (_label, token) => {
      expect(await ApiTokenVerifier.verify(token, SECRET, OPTIONS)).toBeNull()
    })

    it('refuses any token when no secret is given', async () => {
      expect(await ApiTokenVerifier.verify(await sign(claims()), undefined, OPTIONS)).toBeNull()
    })

    it('tolerates the configured clock skew, and no more', async () => {
      const token = await sign(claims({ exp: now() - 20 }))

      expect(await ApiTokenVerifier.verify(token, SECRET, OPTIONS)).not.toBeNull()
      expect(await ApiTokenVerifier.verify(token, SECRET, { ...OPTIONS, clockSkew: 5 })).toBeNull()
    })

    it('keeps only string scopes, and answers none when the claim is missing', async () => {
      expect(await ApiTokenVerifier.verify(await sign(claims({ scopes: ['a', 1, null] })), SECRET, OPTIONS)).toEqual({
        subject: 'person-1',
        scopes: ['a']
      })
      expect(await ApiTokenVerifier.verify(await sign(claims({ scopes: undefined })), SECRET, OPTIONS)).toEqual({
        subject: 'person-1',
        scopes: []
      })
    })
  })

  describe('routeFor', () => {
    const routes: ApiTokenRoute[] = [
      { pattern: '/api/v1/stocks/*', scope: 'market:read' },
      { pattern: '/api/v1/orders', methods: ['post'], scope: 'market:write' }
    ]

    it('matches a prefix pattern for reads by default', () => {
      expect(ApiTokenVerifier.routeFor(routes, 'GET', '/api/v1/stocks/listings')?.scope).toBe('market:read')
      expect(ApiTokenVerifier.routeFor(routes, 'head', '/api/v1/stocks/listings')?.scope).toBe('market:read')
    })

    it('opens no write a route does not name: a read scope never opens a write', () => {
      expect(ApiTokenVerifier.routeFor(routes, 'POST', '/api/v1/stocks/listings')).toBeUndefined()
    })

    it('matches an exact pattern only on its own path and named methods, in any case', () => {
      expect(ApiTokenVerifier.routeFor(routes, 'POST', '/api/v1/orders')?.scope).toBe('market:write')
      expect(ApiTokenVerifier.routeFor(routes, 'GET', '/api/v1/orders')).toBeUndefined()
      expect(ApiTokenVerifier.routeFor(routes, 'POST', '/api/v1/orders/1')).toBeUndefined()
    })

    it('answers nothing for a path no route names', () => {
      expect(ApiTokenVerifier.routeFor(routes, 'GET', '/api/v1/scrapers')).toBeUndefined()
    })
  })
})
