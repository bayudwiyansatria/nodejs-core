/**
 * Types
 */
import type { ApiTokenRoute } from '@/types/tokens/ApiTokenRoute'

/**
 * @interface
 *
 * Which routes accept an API token, and how that token is checked.
 *
 * @remarks
 * A token is a JWT an authentication service signs when an API key is exchanged: the caller as `sub`, the
 * key's `scopes`, and an audience apart from the session's, so a session cannot be presented as a token.
 *
 * With `keySetUrl`, a token is an `ES256` JWT checked against the public keys published there, and the deployment holds
 * no secret. Without it, a token is an `HS256` JWT checked against the secret read from the runtime's environment
 * under `secretName`, `JWT_SECRET` by default, never configured in code.
 *
 * Adapters use these settings to configure token verification.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.2
 * @since 1.5.0
 */
export interface ApiTokenSettings {
  /**
   * The `iss` a token must carry, such as `https://auth.example.com`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  issuer: string

  /**
   * The `aud` a token must carry, such as `example-api`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  audience: string

  /**
   * The routes that accept a token, each with the scope it needs.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  routes: ApiTokenRoute[]

  /**
   * Where the authentication center publishes the public keys its tokens verify with, such as
   * `https://auth.example.com/.well-known/jwks.json`.
   *
   * @remarks
   * When set, tokens are checked against these keys and `secretName` is not read. The adapter fetches and caches the
   * set; the kernel fetches nothing.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  keySetUrl?: string

  /**
   * The environment key holding the signing secret, when `keySetUrl` is not set. Defaults to `JWT_SECRET`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.0
   */
  secretName?: string

  /**
   * Seconds of clock difference tolerated on `exp` and `nbf`. Defaults to 30.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  clockSkew?: number
}
