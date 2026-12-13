/**
 * Core
 */
import { ConfigurationRegistry } from '@/core/ConfigurationRegistry'

/**
 * Registers the application's defaults and overrides.
 *
 * @deprecated Since 1.4.0. Use {@link ConfigurationRegistry#configure} on {@link ConfigurationRegistry.shared};
 *   `configure` is removed in 2.0.0.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.2
 * @since 1.0.0
 */
export const configure: typeof ConfigurationRegistry.configure = (defaults, overrides) =>
  ConfigurationRegistry.shared.configure(defaults, overrides)
