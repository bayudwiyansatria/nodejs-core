/**
 * Security
 */
/**
 * Security
 */
import { SafeComparison } from '@/security/SafeComparison'

/**
 * Whether two strings are equal, in constant time.
 *
 * @deprecated Since 1.4.0. Use {@link SafeComparison.equals}; `timingSafeEqual` is removed in 2.0.0.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.4.0
 * @since 1.0.0
 */
export const timingSafeEqual = (a: string, b: string): boolean => SafeComparison.equals(a, b)
