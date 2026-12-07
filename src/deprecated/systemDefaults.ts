/**
 * Constants
 */
import { SystemDefaults } from '@/constants/SystemDefaults'

/**
 * Types
 */
import type { SystemConfiguration } from '@/types/SystemConfiguration'

/**
 * The kernel's settings before an application's overrides apply.
 *
 * @deprecated Since 1.4.0. Use {@link SystemDefaults.value}; `systemDefaults` is removed in 2.0.0.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.4.0
 * @since 1.0.0
 */
export const systemDefaults: SystemConfiguration = SystemDefaults.value
