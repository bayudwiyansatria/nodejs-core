/**
 * @interface
 *
 * What a verified API token says: who the caller acts as, and what it may reach.
 *
 * @remarks
 * What `ApiTokenVerifier.verify` answers. An adapter's middleware puts it on the request context, so a route can tell a
 * request admitted by a token from one admitted by the estate key.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.0
 * @since 1.5.0
 */
export interface ApiTokenClaims {
  /**
   * The person the token acts as, its `sub`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  subject: string

  /**
   * The token's scopes.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.0
   * @since 1.5.0
   */
  scopes: string[]
}
