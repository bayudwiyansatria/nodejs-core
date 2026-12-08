/**
 * Types
 */
import type { ApiTokenSettings } from '@/types/ApiTokenSettings'
import type { ApiTokenClaims } from '@/types/tokens/ApiTokenClaims'
import type { ApiTokenRoute } from '@/types/tokens/ApiTokenRoute'

/**
 * Verifies a platform API token: an HS256 JWT with an issuer, an audience, a lifetime and scopes.
 *
 * @remarks
 * `HS256` is pinned: a token whose header names any other algorithm, `none` included, is refused before its signature
 * is looked at, so a forged header cannot choose a weaker check. The signature is compared by `crypto.subtle.verify`,
 * which does not leak timing. Every failure answers `null`; why a token was refused is not the caller's to learn.
 *
 * Nothing here knows a runtime. The adapter reads the secret from its environment and the token from the request, and
 * answers the HTTP status; this decides only whether the token is good and whether a route accepts one.
 *
 * @example
 * ```ts
 * const route = ApiTokenVerifier.routeFor(settings.routes, request.method, path)
 * const claims = route && (await ApiTokenVerifier.verify(token, env.JWT_SECRET, settings))
 *
 * if (!claims) return unauthorized()
 * if (!claims.scopes.includes(route.scope)) return forbidden()
 * ```
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.0
 * @since 1.5.0
 */
export class ApiTokenVerifier {
  /**
   * The one algorithm accepted.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  private static readonly ALGORITHM = 'HS256'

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
   * Verifies a token and answers its subject and scopes, or `null`.
   *
   * @param token The token as presented.
   * @param secret The signing secret.
   * @param options The issuer and audience it must carry, and the clock skew tolerated, in seconds.
   * @returns The claims, or `null` for any token that is malformed, mis-signed, expired, not yet valid, without a
   *   subject, or for another issuer or audience.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  public static async verify(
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
        { name: 'HMAC', hash: 'SHA-256' },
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

      const claims = JSON.parse(ApiTokenVerifier.text(payload)) as Record<string, unknown>
      const now = Math.floor(Date.now() / 1000)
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

      return { subject: claims.sub, scopes }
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
