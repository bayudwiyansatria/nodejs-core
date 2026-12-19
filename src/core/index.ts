/**
 * @module
 *
 * The domain layer: what this library does.
 *
 * @remarks
 * Five things live here, and they are the only things in the package that
 * *behave* — everything else is a shape, a constant, or a pure helper:
 *
 * - {@link Service} — the base a business service extends, and the `ok()` /
 *   `fail()` builders it gets from doing so.
 * - {@link Logger} — structured, level-classified lines to the runtime's log
 *   stream, and {@link LogFields}, which decides how much of one is ingested.
 * - {@link ConfigurationRegistry} — the configuration engine, read through
 *   {@link ConfigurationRegistry.shared}. {@link configure} and {@link resolve} are
 *   its deprecated aliases.
 * - {@link Retry} — a bounded retry that reads its budget from `delivery`.
 * - [`noop/`](./noop/index.ts) — implementations that satisfy a capability
 *   without providing it.
 *
 * ## The configuration engine
 *
 * ```
 * Business service
 *        │
 *        ▼
 * Adapters (bindings, services, middleware)
 *        │
 *        ▼
 * ConfigurationRegistry.shared.resolve()  ── reads the registry
 *        ▲
 *        │  seeded once at startup
 * ConfigurationRegistry.shared.configure(defaults, overrides)   ── called by the application
 *        ├── SystemDefaults.value                  this package's half
 *        ├── an adapter's defaults                 the platform's half
 *        └── the application's own overrides
 * ```
 *
 * Everything downstream asks {@link ConfigurationRegistry#resolve} for a module's settings and gets
 * one settled object back. Whether a value was defaulted or overridden is not
 * visible to the caller, and does not need to be.
 *
 * The kernel owns `logging` and `security`; anything a platform resource settles
 * belongs to an adapter package. The application joins the two halves when it
 * calls {@link ConfigurationRegistry#configure}, so supporting another platform edits nothing here.
 *
 * @example
 * ```ts
 * import { ConfigurationRegistry, SystemDefaults } from '@bayudwiyansatria/core'
 *
 * const { configure, resolve } = ConfigurationRegistry.shared
 *
 * configure(
 *   {
 *     ...SystemDefaults.value,
 *     ...platformDefaults
 *   },
 *   overrides
 * )
 *
 * const { level, service } = resolve<LoggingSettings>('logging')
 * ```
 *
 * @author Bayu Dwiyan Satria
 * @version 1.0.0
 * @since 1.0.0
 */
export { Service } from '@/core/Service'
export { Logger } from '@/core/Logger'
export { LogFields } from '@/core/LogFields'
export { ConfigurationRegistry } from '@/core/ConfigurationRegistry'
export { configure } from '@/deprecated/configure'
export { resolve } from '@/deprecated/resolve'
export { Retry } from '@/core/Retry'

export type { RetryOptions } from '@/core/retries/RetryOptions'

export { NoopCacheStore, NoopMessageQueue, NoopRateLimiter, NoopTelemetrySink } from '@/core/noop'
