/**
 * @interface
 *
 * One public key API tokens are verified with: the public half of an ES256 key, as a JWKS document lists it.
 *
 * @remarks
 * EC on P-256, with the `kid` a token's header names. A key carrying a private `d` is still only read for `x` and `y`.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.1
 * @since 1.5.1
 */
export interface PublicSigningKey {
  /**
   * The key type, `EC`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  kty: string

  /**
   * The curve, `P-256`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  crv: string

  /**
   * The public point's x coordinate, base64url.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  x: string

  /**
   * The public point's y coordinate, base64url.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  y: string

  /**
   * The key id a token's header names.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  kid: string

  /**
   * The algorithm the key is for, `ES256` when given.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  alg?: string
}
