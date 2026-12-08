/**
 * Types
 */
import type { ApiTokenRoute } from '@/types/tokens/ApiTokenRoute'

/**
 * @interface
 *
 * Which routes accept a platform API token besides the estate key, and how a token is checked.
 *
 * @remarks
 * A token is a JWT the authentication center signs when a platform API key is exchanged: the person as `sub`, the
 * key's `scopes`, and an audience apart from the session's, so a session cannot be presented as a token.
 *
 * With `keySetUrl`, a token is an `ES256` JWT checked against the public keys published there, and the deployment holds
 * no secret. Without it, a token is an `HS256` JWT checked against the secret read from the runtime's environment
 * under `secretName`, `JWT_SECRET` by default, never configured in code.
 *
 * An adapter's security middleware takes these settings; without them it accepts the estate key alone.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.1
 * @since 1.5.0
 */
export interface ApiTokenSettings {
  /**
   * The `iss` a token must carry, such as `https://account.bayudwiyansatria.com`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  issuer: string

  /**
   * The `aud` a token must carry, such as `bayudwiyansatria-api`.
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
   * `https://account.bayudwiyansatria.com/api/v1/auth/jwks.json`.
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
