/**
 * @module
 *
 * What a platform API token is checked against, and what a verified one says.
 *
 * @remarks
 * Three shapes for one subject: {@link ApiTokenSettings} is what a deployment settles, {@link ApiTokenRoute} is one
 * group of routes and the scope it needs, and {@link ApiTokenClaims} is what a verified token answers.
 *
 * Plain data, declared here rather than beside [`ApiTokenVerifier`](../../security/ApiTokenVerifier.ts) so an
 * adapter's middleware and the authentication center that signs the tokens can share the contract without the
 * verifier.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.0
 * @since 1.5.0
 */
export type { ApiTokenClaims } from '@/types/tokens/ApiTokenClaims'
export type { ApiTokenRoute } from '@/types/tokens/ApiTokenRoute'
export type { ApiTokenSettings } from '@/types/ApiTokenSettings'
