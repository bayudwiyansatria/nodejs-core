/**
 * Utilities
 */
import { Time } from '@/utils/Time'

/**
 * Types
 */
import type { ApiTokenSettings } from '@/types/ApiTokenSettings'
import type { ApiTokenClaims } from '@/types/tokens/ApiTokenClaims'
import type { ApiTokenRoute } from '@/types/tokens/ApiTokenRoute'
import type { PublicSigningKey } from '@/types/tokens/PublicSigningKey'
import type { SigningKeySource } from '@/types/tokens/SigningKeySource'

/**
 * Verifies a platform API token: a JWT with an issuer, an audience, a lifetime and scopes.
 *
 * @remarks
 * Two ways to verify, each pinning its algorithm. {@link ApiTokenVerifier#verifyWithKeys} checks an `ES256` token
 * against the authentication center's published public keys, so the caller holds no secret and cannot mint a token;
 * {@link ApiTokenVerifier#verify} checks an `HS256` token against a shared secret. A token whose header names any other
 * algorithm, `none` included, is refused before its signature is looked at, so a forged header cannot choose a weaker
 * check, and an `HS256` token is never accepted against a public key. The signature is compared by `crypto.subtle.verify`,
 * which does not leak timing. Every failure answers `null`; why a token was refused is not the caller's to learn.
 *
 * Nothing here knows a runtime or fetches anything. The adapter supplies the keys or the secret and the token, and
 * answers the HTTP status; this decides only whether the token is good and whether a route accepts one.
 *
 * Verifying is instance behaviour, because it reads the clock and keeps the imported keys; a test passes its own
 * {@link Time}. Every instance shares the isolate's key cache. Until 1.5.2 `verify` and `verifyWithKeys` were static
 * methods, which remain as deprecated aliases until 2.0.0. Choosing a route depends only on its arguments, so
 * {@link ApiTokenVerifier.routeFor} stays static.
 *
 * @example
 * ```ts
 * const route = ApiTokenVerifier.routeFor(settings.routes, request.method, path)
 * const claims = route && (await new ApiTokenVerifier().verifyWithKeys(token, publishedKeys, settings))
 *
 * if (!claims) return unauthorized()
 * if (!claims.scopes.includes(route.scope)) return forbidden()
 * ```
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.2
 * @since 1.5.0
 */
export class ApiTokenVerifier {
  /**
   * The one algorithm accepted with a shared secret.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  private static readonly ALGORITHM = 'HS256'

  /**
   * The one algorithm accepted with a published public key.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  private static readonly KEY_ALGORITHM = 'ES256'

  /**
   * The imported public keys, by `kid` and coordinates, so a key is imported once per isolate.
   *
   * @remarks
   * Static because the isolate owns it, not an instance: every `ApiTokenVerifier` reads it through
   * {@link ApiTokenVerifier#imported}.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  private static readonly imported = new Map<string, Promise<Awaited<ReturnType<typeof crypto.subtle.importKey>>>>()

  /**
   * The clock difference tolerated when the settings name none, in seconds.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  private static readonly CLOCK_SKEW = 30

  /**
   * The methods a route opens when it names none: reads only.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  private static readonly READ_METHODS = ['GET', 'HEAD']

  /**
   * The imported public keys this instance verifies with: the isolate's cache.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  private readonly imported: Map<string, Promise<Awaited<ReturnType<typeof crypto.subtle.importKey>>>> =
    ApiTokenVerifier.imported

  /**
   * The clock a token's lifetime is checked against.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  private readonly clock: Time

  /**
   * Constructs an ApiTokenVerifier.
   *
   * @param clock The clock a token's lifetime is checked against. Defaults to the system clock.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public constructor(clock: Time = new Time()) {
    this.clock = clock
  }

  /**
   * Verifies an `HS256` token against a shared secret with the system clock.
   *
   * @deprecated Use `new ApiTokenVerifier().verify(...)`. Removed in 2.0.0.
   *
   * @param token The token as presented.
   * @param secret The signing secret.
   * @param options The issuer and audience it must carry, and the clock skew tolerated, in seconds.
   * @returns The claims, or `null` for any token that is refused.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.0
   */
  public static async verify(
    token: string | null | undefined,
    secret: string | null | undefined,
    options: Pick<ApiTokenSettings, 'issuer' | 'audience' | 'clockSkew'>
  ): Promise<ApiTokenClaims | null> {
    return new ApiTokenVerifier().verify(token, secret, options)
  }

  /**
   * Verifies an `ES256` token against published public keys with the system clock and the isolate's key cache.
   *
   * @deprecated Use `new ApiTokenVerifier().verifyWithKeys(...)`. Removed in 2.0.0.
   *
   * @param token The token as presented.
   * @param keys Where the public keys come from.
   * @param options The issuer and audience it must carry, and the clock skew tolerated, in seconds.
   * @returns The claims, or `null` for any token that is refused.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.1
   */
  public static async verifyWithKeys(
    token: string | null | undefined,
    keys: SigningKeySource,
    options: Pick<ApiTokenSettings, 'issuer' | 'audience' | 'clockSkew'>
  ): Promise<ApiTokenClaims | null> {
    return new ApiTokenVerifier().verifyWithKeys(token, keys, options)
  }

  /**
   * Verifies an `HS256` token against a shared secret, and answers its subject and scopes, or `null`.
   *
   * @remarks
   * A shared secret lets whoever holds it mint tokens too. Prefer {@link ApiTokenVerifier#verifyWithKeys} wherever the
   * authentication center publishes its keys.
   *
   * @param token The token as presented.
   * @param secret The signing secret.
   * @param options The issuer and audience it must carry, and the clock skew tolerated, in seconds.
   * @returns The claims, or `null` for any token that is malformed, mis-signed, expired, not yet valid, without a
   *   subject, or for another issuer or audience.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public async verify(
    token: string | null | undefined,
    secret: string | null | undefined,
    options: Pick<ApiTokenSettings, 'issuer' | 'audience' | 'clockSkew'>
  ): Promise<ApiTokenClaims | null> {
    if (!token || !secret) {
      return null
    }

    try {
      const segments = token.split('.')

      if (segments.length !== 3) {
        return null
      }

      const [header, payload, signature] = segments

      if ((JSON.parse(ApiTokenVerifier.text(header)) as { alg?: unknown }).alg !== ApiTokenVerifier.ALGORITHM) {
        return null
      }

      const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(secret),
        {
          name: 'HMAC',
          hash: 'SHA-256'
        },
        false,
        ['verify']
      )
      const signed = await crypto.subtle.verify(
        'HMAC',
        key,
        ApiTokenVerifier.bytes(signature),
        new TextEncoder().encode(`${header}.${payload}`)
      )

      if (!signed) {
        return null
      }

      return this.accept(payload, options)
    } catch {
      return null
    }
  }

  /**
   * Verifies an `ES256` token against published public keys, and answers its subject and scopes, or `null`.
   *
   * @remarks
   * The header must name `ES256` and a `kid`; the key comes from `keys`, which an adapter fills from the authentication
   * center's key set. A token for an unknown `kid`, or a key the source cannot supply, is refused.
   *
   * @param token The token as presented.
   * @param keys Where the public keys come from.
   * @param options The issuer and audience it must carry, and the clock skew tolerated, in seconds.
   * @returns The claims, or `null` for any token that is malformed, mis-signed, for an unknown key, expired, not yet
   *   valid, without a subject, or for another issuer or audience.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public async verifyWithKeys(
    token: string | null | undefined,
    keys: SigningKeySource,
    options: Pick<ApiTokenSettings, 'issuer' | 'audience' | 'clockSkew'>
  ): Promise<ApiTokenClaims | null> {
    if (!token) {
      return null
    }

    try {
      const segments = token.split('.')

      if (segments.length !== 3) {
        return null
      }

      const [header, payload, signature] = segments
      const { alg, kid } = JSON.parse(ApiTokenVerifier.text(header)) as { alg?: unknown; kid?: unknown }

      if (alg !== ApiTokenVerifier.KEY_ALGORITHM || typeof kid !== 'string' || kid.length === 0) {
        return null
      }

      const published = await keys.key(kid)

      if (
        !published ||
        published.kty !== 'EC' ||
        published.crv !== 'P-256' ||
        (published.alg !== undefined && published.alg !== ApiTokenVerifier.KEY_ALGORITHM)
      ) {
        return null
      }

      const signed = await crypto.subtle.verify(
        {
          name: 'ECDSA',
          hash: 'SHA-256'
        },
        await this.publicKey(published),
        ApiTokenVerifier.bytes(signature),
        new TextEncoder().encode(`${header}.${payload}`)
      )

      if (!signed) {
        return null
      }

      return this.accept(payload, options)
    } catch {
      return null
    }
  }

  /**
   * The first route a method and path fall under, or `undefined` when none accepts a token there.
   *
   * @remarks
   * A pattern matches as `SecuritySettings.excludedRoutes` does: an exact path, or a prefix ending in `/*`. A route that
   * names no methods opens `GET` and `HEAD` only.
   *
   * @param routes The configured routes.
   * @param method The request method.
   * @param path The request path.
   * @returns The route, or `undefined`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  public static routeFor(routes: ApiTokenRoute[], method: string, path: string): ApiTokenRoute | undefined {
    return routes.find(
      route =>
        (route.methods ?? ApiTokenVerifier.READ_METHODS)
          .map(name => name.toUpperCase())
          .includes(method.toUpperCase()) &&
        (route.pattern.endsWith('/*') ? path.startsWith(route.pattern.slice(0, -1)) : path === route.pattern)
    )
  }

  /**
   * Checks a signed payload's claims and answers its subject and scopes, or `null`.
   *
   * @param payload The payload segment, base64url.
   * @param options The issuer and audience it must carry, and the clock skew tolerated, in seconds.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.1
   */
  private accept(
    payload: string,
    options: Pick<ApiTokenSettings, 'issuer' | 'audience' | 'clockSkew'>
  ): ApiTokenClaims | null {
    const claims = JSON.parse(ApiTokenVerifier.text(payload)) as Record<string, unknown>
    const now = Math.floor(this.clock.now() / 1000)
    const skew = options.clockSkew ?? ApiTokenVerifier.CLOCK_SKEW

    if (
      typeof claims.sub !== 'string' ||
      claims.sub.length === 0 ||
      typeof claims.exp !== 'number' ||
      claims.exp + skew < now ||
      (typeof claims.nbf === 'number' && claims.nbf - skew > now) ||
      claims.iss !== options.issuer ||
      claims.aud !== options.audience
    ) {
      return null
    }

    const scopes = Array.isArray(claims.scopes)
      ? claims.scopes.filter((scope): scope is string => typeof scope === 'string')
      : []

    return {
      subject: claims.sub,
      scopes
    }
  }

  /**
   * Imports a published key for verifying, once per isolate.
   *
   * @param published The public key.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.1
   */
  private publicKey(published: PublicSigningKey): Promise<Awaited<ReturnType<typeof crypto.subtle.importKey>>> {
    const id = `${published.kid}:${published.x}:${published.y}`
    let key = this.imported.get(id)

    if (!key) {
      const { kty, crv, x, y } = published

      key = crypto.subtle.importKey(
        'jwk',
        {
          kty,
          crv,
          x,
          y
        },
        {
          name: 'ECDSA',
          namedCurve: 'P-256'
        },
        false,
        ['verify']
      )
      key.catch(() => this.imported.delete(id))
      this.imported.set(id, key)
    }

    return key
  }

  /**
   * Decodes a base64url segment to bytes.
   *
   * @param segment The segment.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  private static bytes(segment: string): Uint8Array {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
    const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))

    return Uint8Array.from(binary, character => character.charCodeAt(0))
  }

  /**
   * Decodes a base64url segment to UTF-8 text.
   *
   * @param segment The segment.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  private static text(segment: string): string {
    return new TextDecoder().decode(ApiTokenVerifier.bytes(segment))
  }
}
