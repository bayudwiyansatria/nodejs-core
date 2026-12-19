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
 * An application calls {@link ConfigurationRegistry#configure} on {@link ConfigurationRegistry.shared} once, before
 * anything resolves a setting; every accessor then reads its module through {@link ConfigurationRegistry#resolve}.
 * Until 1.4.0 these were the functions `configure` and `resolve`, and until 1.5.2 the static methods of the same
 * names; both remain as deprecated aliases until 2.0.0.
 *
 * The registry keeps state, so it is an instance. {@link ConfigurationRegistry.shared} is the one every class in this
 * package reads, so there is one registered surface per loaded copy of this package. A bundler that inlines a second
 * copy therefore breaks configuration; see the diagnostic in {@link ConfigurationRegistry#resolve}. A test may build
 * its own registry and hand it to a class that takes one, such as {@link Retry}.
 *
 * @example
 * ```ts
 * const { configure, resolve } = ConfigurationRegistry.shared
 *
 * configure(SystemDefaults.value, overrides)
 * resolve<LoggingSettings>('logging')
 * ```
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.2
 * @since 1.0.0
 */
export class ConfigurationRegistry {
  /**
   * The registry this package's own classes read, and the one an application configures.
   *
   * @remarks
   * Static because the package's design needs exactly one registered surface: the application writes it at startup
   * and every `Logger`, `LogFields` and `Retry` reads it afterwards without being handed it.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public static readonly shared = new ConfigurationRegistry()

  /**
   * The settings each module starts from, as the application registered them.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  private defaults: Record<string, unknown>

  /**
   * The application's overrides, by module.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  private overrides: Record<string, unknown>

  /**
   * Constructs a ConfigurationRegistry.
   *
   * @param defaults Every module's settings before any override applies. Empty until {@link configure} runs.
   * @param overrides Partial per-module overrides. Empty until {@link configure} runs.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public constructor(defaults: Record<string, unknown> = {}, overrides: Record<string, unknown> = {}) {
    this.defaults = defaults
    this.overrides = overrides
  }

  /**
   * The settings each module starts from, as the application registered them on the shared registry.
   *
   * @deprecated Use `ConfigurationRegistry.shared.configure(...)` to register and
   *   `ConfigurationRegistry.shared.resolve(...)` to read. Removed in 2.0.0.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.0.0
   */
  public static get defaults(): Record<string, unknown> {
    return ConfigurationRegistry.shared.defaults
  }

  /**
   * Replaces the shared registry's defaults.
   *
   * @deprecated Use `ConfigurationRegistry.shared.configure(...)`. Removed in 2.0.0.
   *
   * @param value The settings each module starts from.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.0.0
   */
  public static set defaults(value: Record<string, unknown>) {
    ConfigurationRegistry.shared.defaults = value
  }

  /**
   * The application's overrides on the shared registry, by module.
   *
   * @deprecated Use `ConfigurationRegistry.shared.configure(...)` to register and
   *   `ConfigurationRegistry.shared.resolve(...)` to read. Removed in 2.0.0.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.0.0
   */
  public static get overrides(): Record<string, unknown> {
    return ConfigurationRegistry.shared.overrides
  }

  /**
   * Replaces the shared registry's overrides.
   *
   * @deprecated Use `ConfigurationRegistry.shared.configure(...)`. Removed in 2.0.0.
   *
   * @param value The application's overrides, by module.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.0.0
   */
  public static set overrides(value: Record<string, unknown>) {
    ConfigurationRegistry.shared.overrides = value
  }

  /**
   * Registers the configuration surface on the shared registry.
   *
   * @deprecated Use `ConfigurationRegistry.shared.configure(...)`. Removed in 2.0.0.
   *
   * @typeParam C The assembled configuration surface.
   *
   * @param defaults Every module's settings before any override applies.
   * @param overrides Partial per-module overrides. Omit for defaults alone.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.4.0
   */
  public static configure<C extends object>(defaults: C, overrides: Overrides<C> = {}): void {
    ConfigurationRegistry.shared.configure(defaults, overrides)
  }

  /**
   * Resolves a module's configuration from the shared registry.
   *
   * @deprecated Use `ConfigurationRegistry.shared.resolve(...)`. Removed in 2.0.0.
   *
   * @typeParam S The settings shape the caller expects back.
   *
   * @param module Name of the module to resolve.
   * @returns The module's settings, with any override applied over the default.
   *
   * @throws {@link ConfigurationError} When the module is registered in neither the defaults nor the overrides.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.4.0
   */
  public static resolve<S = unknown>(module: string): S {
    return ConfigurationRegistry.shared.resolve<S>(module)
  }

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
   * An arrow-function field, so `const { configure } = ConfigurationRegistry.shared` keeps its registry.
   *
   * @example
   * ```ts
   * import { ConfigurationRegistry, SystemDefaults } from '@bayudwiyansatria/core'
   * import { platformDefaults } from '<the-adapter-package>'
   * import { overrides } from 'config'
   *
   * ConfigurationRegistry.shared.configure(
   *   {
   *     ...SystemDefaults.value,
   *     ...platformDefaults
   *   },
   *   overrides
   * )
   * ```
   *
   * @typeParam C The assembled configuration surface.
   *
   * @param defaults Every module's settings before any override applies.
   * @param overrides Partial per-module overrides. Omit for defaults alone.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public readonly configure = <C extends object>(defaults: C, overrides: Overrides<C> = {}): void => {
    this.defaults = defaults as Record<string, unknown>
    this.overrides = overrides as Record<string, unknown>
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
   * An arrow-function field, so `const { resolve } = ConfigurationRegistry.shared` keeps its registry.
   *
   * @example
   * ```ts
   * const settings = ConfigurationRegistry.shared.resolve<CacheSettings>('cache')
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
   * @version 1.5.2
   * @since 1.5.2
   */
  public readonly resolve = <S = unknown>(module: string): S => {
    const base = Object.prototype.hasOwnProperty.call(this.defaults, module)
      ? (this.defaults[module] as Record<string, unknown> | undefined)
      : undefined
    const override = Object.prototype.hasOwnProperty.call(this.overrides, module)
      ? (this.overrides[module] as Record<string, unknown> | undefined)
      : undefined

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

    const resolved: Record<string, unknown> = {
      ...base
    }

    for (const [key, value] of Object.entries(override)) {
      if (value !== undefined) {
        resolved[key] = value
      }
    }

    return resolved as S
  }
}
