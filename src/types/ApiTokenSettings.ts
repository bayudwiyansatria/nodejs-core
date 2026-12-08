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
 * A token is an HS256 JWT the authentication center signs when a platform API key is exchanged: the person as `sub`,
 * the key's `scopes`, and an audience apart from the session's, so a session cannot be presented as a token. The
 * secret is read from the runtime's environment under `secretName`, `JWT_SECRET` by default, and never configured in
 * code.
 *
 * An adapter's security middleware takes these settings; without them it accepts the estate key alone.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.0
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
   * The environment key holding the signing secret. Defaults to `JWT_SECRET`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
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
