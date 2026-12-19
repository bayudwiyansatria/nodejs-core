/**
 * Security
 */
import { ApiTokenVerifier } from '@/index'

/**
 * Utilities
 */
import { Time } from '@/index'

/**
 * Types
 */
import type { ApiTokenRoute } from '@/index'

/**
 * A case a verifier refuses: its label, and the claims that override a valid token's.
 */
type RefusedClaims = [label: string, overrides: Record<string, unknown>]

/**
 * Platform API tokens, since 1.5.0.
 *
 * @remarks
 * Tokens are signed here with the same HS256 construction the authentication center uses, so a spec that passes means
 * a real token would pass.
 */
describe('ApiTokenVerifier', () => {
  const verifier = new ApiTokenVerifier()
  const SECRET = 'jwt-secret-for-tests'
  const ISSUER = 'https://account.example'
  const AUDIENCE = 'example-api'
  const OPTIONS = {
    issuer: ISSUER,
    audience: AUDIENCE
  }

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
    const message = `${encode({
      alg,
      typ: 'JWT'
    })}.${encode(claims)}`
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      {
        name: 'HMAC',
        hash: 'SHA-256'
      },
      false,
      ['sign']
    )
    const signature = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)))

    return `${message}.${base64url(signature)}`
  }

  /**
   * Drops a token's signature, leaving the trailing dot of an unsigned token.
   */
  const unsigned = (token: string) => token.split('.').slice(0, 2).join('.') + '.'

  const now = () => Math.floor(Date.now() / 1000)
  const claims = (overrides: Record<string, unknown> = {}) => ({
    sub: 'person-1',
    scopes: ['items:read'],
    iss: ISSUER,
    aud: AUDIENCE,
    iat: now(),
    exp: now() + 900,
    ...overrides
  })

  describe('verifyWithKeys', () => {
    type Pair = {
      privateKey: Parameters<typeof crypto.subtle.sign>[1]
      publicKey: Parameters<typeof crypto.subtle.exportKey>[1]
    }

    const generate = async () =>
      (await crypto.subtle.generateKey(
        {
          name: 'ECDSA',
          namedCurve: 'P-256'
        },
        true,
        ['sign', 'verify']
      )) as unknown as Pair

    /**
     * The published form of a pair's public key, as the authentication center's key set lists it.
     */
    const publish = async (pair: Pair, kid: string) => {
      const { kty, crv, x, y } = (await crypto.subtle.exportKey('jwk', pair.publicKey)) as Record<string, string>

      return {
        kty,
        crv,
        x,
        y,
        kid,
        alg: 'ES256'
      }
    }

    /**
     * Signs an ES256 token with the given claims and header.
     */
    const signEs256 = async (pair: Pair, payload: Record<string, unknown>, header: Record<string, unknown>) => {
      const encode = (value: unknown) => base64url(new TextEncoder().encode(JSON.stringify(value)))
      const message = `${encode({
        typ: 'JWT',
        ...header
      })}.${encode(payload)}`
      const signature = new Uint8Array(
        await crypto.subtle.sign(
          {
            name: 'ECDSA',
            hash: 'SHA-256'
          },
          pair.privateKey,
          new TextEncoder().encode(message)
        )
      )

      return `${message}.${base64url(signature)}`
    }

    /**
     * The header of a token signed under the published kid.
     */
    const k1Header = {
      alg: 'ES256',
      kid: 'k1'
    }

    let pair: Pair
    let other: Pair
    let keys: Record<string, Awaited<ReturnType<typeof publish>>>
    const source = {
      key: async (kid: string) => keys[kid] ?? null
    }

    beforeAll(async () => {
      pair = await generate()
      other = await generate()
      keys = {
        k1: await publish(pair, 'k1')
      }
    })

    it('answers the subject and scopes of a token signed by a published key', async () => {
      const token = await signEs256(pair, claims(), k1Header)
      const expected = {
        subject: 'person-1',
        scopes: ['items:read']
      }

      const verified = await verifier.verifyWithKeys(token, source, OPTIONS)
      const verifiedAgain = await verifier.verifyWithKeys(token, source, OPTIONS)

      expect(verified).toEqual(expected)
      expect(verifiedAgain).not.toBeNull()
    })

    it('refuses a token for a kid the source does not know', async () => {
      const header = {
        alg: 'ES256',
        kid: 'k9'
      }
      const token = await signEs256(pair, claims(), header)

      const verified = await verifier.verifyWithKeys(token, source, OPTIONS)

      expect(verified).toBeNull()
    })

    it('refuses a token signed by another key under a published kid', async () => {
      const token = await signEs256(other, claims(), k1Header)

      const verified = await verifier.verifyWithKeys(token, source, OPTIONS)

      expect(verified).toBeNull()
    })

    it('refuses an HS256 or unsigned token, whatever key it names', async () => {
      const noneHeader = {
        alg: 'none',
        kid: 'k1'
      }
      const hs256 = await sign(claims())
      const none = unsigned(await signEs256(pair, claims(), noneHeader))

      const verifiedHs256 = await verifier.verifyWithKeys(hs256, source, OPTIONS)
      const verifiedNone = await verifier.verifyWithKeys(none, source, OPTIONS)

      expect(verifiedHs256).toBeNull()
      expect(verifiedNone).toBeNull()
    })

    it('refuses a token without a kid', async () => {
      const header = {
        alg: 'ES256'
      }
      const token = await signEs256(pair, claims(), header)

      const verified = await verifier.verifyWithKeys(token, source, OPTIONS)

      expect(verified).toBeNull()
    })

    const refusedClaims: RefusedClaims[] = [
      [
        'an expired token',
        {
          exp: now() - 120
        }
      ],
      [
        'another audience, such as a session',
        {
          aud: 'example'
        }
      ],
      [
        'another issuer',
        {
          iss: 'https://evil.example'
        }
      ],
      [
        'no subject',
        {
          sub: ''
        }
      ]
    ]

    it.each(refusedClaims)('refuses %s', async (_label, overrides) => {
      const token = await signEs256(pair, claims(overrides), k1Header)

      const verified = await verifier.verifyWithKeys(token, source, OPTIONS)

      expect(verified).toBeNull()
    })

    it('refuses a key the source publishes for another algorithm or curve', async () => {
      const token = await signEs256(pair, claims(), k1Header)
      const published = keys.k1
      const wrongKeys = [
        {
          ...published,
          alg: 'RS256'
        },
        {
          ...published,
          crv: 'P-384'
        },
        {
          ...published,
          kty: 'RSA'
        }
      ]

      for (const wrong of wrongKeys) {
        const wrongSource = {
          key: async () => wrong
        }

        const verified = await verifier.verifyWithKeys(token, wrongSource, OPTIONS)

        expect(verified).toBeNull()
      }
    })

    it('refuses when the source fails or has nothing, and for no token', async () => {
      const token = await signEs256(pair, claims(), k1Header)
      const failing = {
        key: () => Promise.reject(new Error('unreachable'))
      }
      const empty = {
        key: async () => null
      }
      const malformed = 'not.a.token'

      const fromFailing = await verifier.verifyWithKeys(token, failing, OPTIONS)
      const fromEmpty = await verifier.verifyWithKeys(token, empty, OPTIONS)
      const withoutToken = await verifier.verifyWithKeys(undefined, source, OPTIONS)
      const fromMalformed = await verifier.verifyWithKeys(malformed, source, OPTIONS)

      expect(fromFailing).toBeNull()
      expect(fromEmpty).toBeNull()
      expect(withoutToken).toBeNull()
      expect(fromMalformed).toBeNull()
    })
  })

  describe('verify', () => {
    it('answers the subject and scopes of a valid token', async () => {
      const token = await sign(claims())
      const expected = {
        subject: 'person-1',
        scopes: ['items:read']
      }

      const verified = await verifier.verify(token, SECRET, OPTIONS)

      expect(verified).toEqual(expected)
    })

    it('checks the lifetime against the clock it was given', async () => {
      const later = new Time()
      const token = await sign(claims())

      jest.spyOn(later, 'now').mockReturnValue(Date.now() + 3_600_000)
      const laterVerifier = new ApiTokenVerifier(later)

      const verified = await laterVerifier.verify(token, SECRET, OPTIONS)

      expect(verified).toBeNull()
    })

    const refusedClaims: RefusedClaims[] = [
      [
        'an expired token',
        {
          exp: now() - 120
        }
      ],
      [
        'a token not valid yet',
        {
          nbf: now() + 120
        }
      ],
      [
        'another issuer',
        {
          iss: 'https://evil.example'
        }
      ],
      [
        'another audience, such as a session',
        {
          aud: 'example'
        }
      ],
      [
        'no subject',
        {
          sub: ''
        }
      ],
      [
        'no expiry',
        {
          exp: undefined
        }
      ]
    ]

    it.each(refusedClaims)('refuses %s', async (_label, overrides) => {
      const token = await sign(claims(overrides))

      const verified = await verifier.verify(token, SECRET, OPTIONS)

      expect(verified).toBeNull()
    })

    it('refuses a token signed with another secret', async () => {
      const otherSecret = 'another-secret'
      const token = await sign(claims(), otherSecret)

      const verified = await verifier.verify(token, SECRET, OPTIONS)

      expect(verified).toBeNull()
    })

    it('refuses a header naming another algorithm, none included', async () => {
      const none = unsigned(await sign(claims(), SECRET, 'none'))
      const hs512 = await sign(claims(), SECRET, 'HS512')

      const verifiedNone = await verifier.verify(none, SECRET, OPTIONS)
      const verifiedHs512 = await verifier.verify(hs512, SECRET, OPTIONS)

      expect(verifiedNone).toBeNull()
      expect(verifiedHs512).toBeNull()
    })

    const malformedTokens = [
      ['no token', undefined],
      ['an empty token', ''],
      ['two segments', 'a.b'],
      ['segments that are not base64url JSON', 'not.a.token']
    ]

    it.each(malformedTokens)('refuses %s', async (_label, token) => {
      const verified = await verifier.verify(token, SECRET, OPTIONS)

      expect(verified).toBeNull()
    })

    it('refuses any token when no secret is given', async () => {
      const token = await sign(claims())

      const verified = await verifier.verify(token, undefined, OPTIONS)

      expect(verified).toBeNull()
    })

    it('tolerates the configured clock skew, and no more', async () => {
      const expiry = {
        exp: now() - 20
      }
      const token = await sign(claims(expiry))
      const strict = {
        ...OPTIONS,
        clockSkew: 5
      }

      const tolerated = await verifier.verify(token, SECRET, OPTIONS)
      const refused = await verifier.verify(token, SECRET, strict)

      expect(tolerated).not.toBeNull()
      expect(refused).toBeNull()
    })

    it('keeps only string scopes, and answers none when the claim is missing', async () => {
      const mixedScopes = {
        scopes: ['a', 1, null]
      }
      const missingScopes = {
        scopes: undefined
      }
      const mixed = await sign(claims(mixedScopes))
      const missing = await sign(claims(missingScopes))
      const expectedFromMixed = {
        subject: 'person-1',
        scopes: ['a']
      }
      const expectedFromMissing = {
        subject: 'person-1',
        scopes: []
      }

      const fromMixed = await verifier.verify(mixed, SECRET, OPTIONS)
      const fromMissing = await verifier.verify(missing, SECRET, OPTIONS)

      expect(fromMixed).toEqual(expectedFromMixed)
      expect(fromMissing).toEqual(expectedFromMissing)
    })
  })

  describe('routeFor', () => {
    const routes: ApiTokenRoute[] = [
      {
        pattern: '/api/v1/items/*',
        scope: 'items:read'
      },
      {
        pattern: '/api/v1/orders',
        methods: ['post'],
        scope: 'items:write'
      }
    ]

    it('matches a prefix pattern for reads by default', () => {
      const path = '/api/v1/items/list'
      const expectedScope = 'items:read'

      const get = ApiTokenVerifier.routeFor(routes, 'GET', path)
      const head = ApiTokenVerifier.routeFor(routes, 'head', path)

      expect(get?.scope).toBe(expectedScope)
      expect(head?.scope).toBe(expectedScope)
    })

    it('opens no write a route does not name: a read scope never opens a write', () => {
      const path = '/api/v1/items/list'

      const post = ApiTokenVerifier.routeFor(routes, 'POST', path)

      expect(post).toBeUndefined()
    })

    it('matches an exact pattern only on its own path and named methods, in any case', () => {
      const path = '/api/v1/orders'
      const childPath = '/api/v1/orders/1'
      const expectedScope = 'items:write'

      const post = ApiTokenVerifier.routeFor(routes, 'POST', path)
      const get = ApiTokenVerifier.routeFor(routes, 'GET', path)
      const postToChild = ApiTokenVerifier.routeFor(routes, 'POST', childPath)

      expect(post?.scope).toBe(expectedScope)
      expect(get).toBeUndefined()
      expect(postToChild).toBeUndefined()
    })

    it('answers nothing for a path no route names', () => {
      const path = '/api/v1/admin'

      const get = ApiTokenVerifier.routeFor(routes, 'GET', path)

      expect(get).toBeUndefined()
    })
  })
})
