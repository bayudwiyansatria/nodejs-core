/**
 * @module
 *
 * What a platform API token is checked against, and what a verified one says.
 *
 * @remarks
 * Five shapes for one subject: {@link ApiTokenSettings} is what a deployment settles, {@link ApiTokenRoute} is one
 * group of routes and the scope it needs, {@link ApiTokenClaims} is what a verified token answers,
 * {@link PublicSigningKey} is one published key, and {@link SigningKeySource} is where an adapter supplies them from.
 *
 * Plain data, declared here rather than beside [`ApiTokenVerifier`](../../security/ApiTokenVerifier.ts) so an
 * adapter's middleware and the authentication center that signs the tokens can share the contract without the
 * verifier.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.1
 * @since 1.5.0
 */
export type { ApiTokenClaims } from '@/types/tokens/ApiTokenClaims'
export type { ApiTokenRoute } from '@/types/tokens/ApiTokenRoute'
export type { ApiTokenSettings } from '@/types/ApiTokenSettings'
export type { PublicSigningKey } from '@/types/tokens/PublicSigningKey'
export type { SigningKeySource } from '@/types/tokens/SigningKeySource'
