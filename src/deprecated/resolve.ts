/**
 * Core
 */
import { ConfigurationRegistry } from '@/core/ConfigurationRegistry'

/**
 * A module's settings: its defaults with the application's overrides applied.
 *
 * @deprecated Since 1.4.0. Use {@link ConfigurationRegistry.resolve}; `resolve` is removed in 2.0.0.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.4.0
 * @since 1.0.0
 */
export const resolve: typeof ConfigurationRegistry.resolve = module => ConfigurationRegistry.resolve(module)
