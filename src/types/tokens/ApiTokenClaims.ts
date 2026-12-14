/**
 * @interface
 *
 * What a verified API token says: who the caller acts as, and what it may reach.
 *
 * @remarks
 * Returned by API token verification. An adapter can attach the subject and scopes to its request context.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.2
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
