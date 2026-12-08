/**
 * Types
 */
import type { PublicSigningKey } from '@/types/tokens/PublicSigningKey'

/**
 * @interface
 *
 * Where the public keys API tokens are verified with come from.
 *
 * @remarks
 * The kernel verifies a signature but fetches nothing, so an adapter implements this: it reads the authentication
 * center's published key set, caches it, and answers the key a token's `kid` names. Answering `null` for a key it
 * cannot find, or a set it cannot read, refuses the token.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.1
 * @since 1.5.1
 */
export interface SigningKeySource {
  /**
   * The public key a token's `kid` names, or `null`.
   *
   * @param kid The key id from the token's header.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.1
   * @since 1.5.1
   */
  key(kid: string): Promise<PublicSigningKey | null>
}
