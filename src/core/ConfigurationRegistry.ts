/**
 * Exceptions
 */
import { ConfigurationError } from '@/exceptions/ConfigurationError'

/**
 * Types
 */
import type { Overrides } from '@/types/Overrides'

/**
 * The configuration surface: what an application registers at startup, and how a module reads its settings.
 *
 * @remarks
 * An application calls {@link ConfigurationRegistry.configure} once, before anything resolves a setting; every
 * accessor then reads its module through {@link ConfigurationRegistry.resolve}. Until 1.4.0 these were the functions
 * `configure` and `resolve`, which remain as deprecated aliases until 2.0.0.
 *
 * The registered surface is static state, so there is one per loaded copy of this package. A bundler that inlines a
 * second copy therefore breaks configuration; see the diagnostic in {@link ConfigurationRegistry.resolve}.
 *
 * @author Bayu Dwiyan Satria
 * @version 1.4.0
 * @since 1.0.0
 */
export class ConfigurationRegistry {
  /**
   * The settings each module starts from, as the application registered them.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.4.0
   * @since 1.0.0
   */
  public static defaults: Record<string, unknown> = {}

  /**
   * The application's overrides, by module.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.4.0
   * @since 1.0.0
   */
  public static overrides: Record<string, unknown> = {}

  /**
   * Registers the configuration surface this process runs on.
   *
   * Call once at startup, before anything resolves a setting. Everything
   * downstream reads it back through {@link resolve}.
   *
   * @remarks
   * The application assembles the surface, because it is the only layer that
   * knows every half of it: this package supplies the runtime-neutral defaults, an
   * adapter package supplies the platform-backed ones, and the application
   * supplies the overrides. Nothing here cares which half a key came from, so
   * supporting another platform means editing the application rather than this
   * file.
   *
   * A second call replaces the surface rather than merging into it. That keeps a
   * single call unambiguous, and gives a test a clean way to install a fixture.
   *
   * @example
   * ```ts
   * import { configure, systemDefaults } from '@bayudwiyansatria/core'
   * import { platformDefaults } from '<the-adapter-package>'
   * import { overrides } from 'config'
   *
   * configure({ ...systemDefaults, ...platformDefaults }, overrides)
   * ```
   *
   * @typeParam C The assembled configuration surface.
   *
   * @param defaults Every module's settings before any override applies.
   * @param overrides Partial per-module overrides. Omit for defaults alone.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.4.0
   * @since 1.4.0
   */
  public static configure<C extends object>(defaults: C, overrides: Overrides<C> = {}): void {
    ConfigurationRegistry.defaults = defaults as Record<string, unknown>
    ConfigurationRegistry.overrides = overrides as Record<string, unknown>
  }

  /**
   * Resolves a module's configuration.
   *
   * The one way the rest of the system reads configuration. Callers get a settled
   * object and never learn whether a value was defaulted or overridden.
   *
   * Merging is per field, not per module: an override naming only `model` keeps
   * the default `binding`, so a partial override cannot blank the rest. A field
   * set to `undefined` is ignored for the same reason — `{ model: undefined }`
   * means "no opinion", not "erase it".
   *
   * @remarks
   * The surface is registered by the application, through {@link configure}.
   * Keeping that edge in one place is what lets business logic stay unaware of
   * where settings come from.
   *
   * The type argument is explicit because this package cannot know the assembled
   * surface. The caller declares the shape it expects; the application is
   * responsible for having registered something that matches.
   *
   * @example
   * ```ts
   * const settings = resolve<CacheSettings>('cache')
   * // { ttl: 300 }
   * ```
   *
   * @typeParam S The settings shape the caller expects back.
   *
   * @param module Name of the module to resolve.
   * @returns The module's settings, with any override applied over the default.
   *
   * @throws {@link ConfigurationError} When the module is registered in neither
   * the defaults nor the overrides — almost always because `configure()` has not
   * run yet, or because a second copy of this package is loaded.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.4.0
   * @since 1.4.0
   */
  public static resolve<S = unknown>(module: string): S {
    const base = ConfigurationRegistry.defaults[module] as Record<string, unknown> | undefined
    const override = ConfigurationRegistry.overrides[module] as Record<string, unknown> | undefined

    /*
     * Throw rather than return undefined. Otherwise the fault surfaces at
     * whichever binding first dereferences the settings, where the message names
     * the cache instead of the missing configure() call behind it.
     */
    if (base === undefined && override === undefined) {
      throw new ConfigurationError(module)
    }

    if (!override) {
      return base as S
    }

    const resolved: Record<string, unknown> = { ...base }

    for (const [key, value] of Object.entries(override)) {
      if (value !== undefined) {
        resolved[key] = value
      }
    }

    return resolved as S
  }
}
