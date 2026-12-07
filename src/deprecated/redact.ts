/**
 * Security
 */
/**
 * Security
 */
import { Redactor } from '@/security/Redactor'

/**
 * Masks the values of sensitive keys.
 *
 * @deprecated Since 1.4.0. Use {@link Redactor.redact}; `redact` is removed in 2.0.0.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.4.0
 * @since 1.2.0
 */
export const redact = <T>(value: T, depth = 0): T => Redactor.redact(value, depth)
