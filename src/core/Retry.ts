/**
 * Core
 */
import { ConfigurationRegistry } from '@/core/ConfigurationRegistry'

/**
 * Types
 */
import type { DeliverySettings } from '@/types/DeliverySettings'
import type { RetryOptions } from '@/core/retries/RetryOptions'

/**
 * @class
 *
 * Retries an operation with a bounded attempt count and exponential backoff.
 *
 * @remarks
 * Reads `delivery.retries` and `delivery.retryBackoffMs` from its registry inside each call, after application
 * configuration. Callers can override either setting in RetryOptions.
 *
 * An instance, because it depends on two things a test needs to replace: the registry it reads `delivery` from and
 * the wait between attempts. Both default to what a deployment uses, so `new Retry()` behaves as `Retry.run` did.
 *
 * The default policy identifies HTTP failures by an Error's numeric `status`
 * field. Supply `isRetryable` for application-specific failures.
 *
 * Operations must be safe to repeat. Callers are responsible for idempotent writes.
 *
 * @example
 * ```ts
 * const body = await new Retry().run(() => client.get(url), {
 *   logger: log,
 *   event: 'rates.retry'
 * })
 * ```
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.2
 * @since 1.3.1
 */
export class Retry {
  /**
   * HTTP statuses eligible for retry by the default policy.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.4.0
   * @since 1.4.0
   */
  private static readonly TRANSIENT_STATUS: ReadonlySet<number> = new Set([429, 500, 502, 503, 504])

  /**
   * Where `delivery.retries` and `delivery.retryBackoffMs` are read from.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  private readonly registry: ConfigurationRegistry

  /**
   * Waits for a number of milliseconds.
   *
   * @param ms How long to wait.
   * @returns A promise that settles after the delay.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.4.0
   */
  private readonly sleep: (ms: number) => Promise<void>

  /**
   * Constructs a Retry.
   *
   * @param registry Where the `delivery` defaults are read from. Defaults to the shared registry.
   * @param sleep Waits between attempts. Defaults to a timer; a test passes one that settles at once.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public constructor(
    registry: ConfigurationRegistry = ConfigurationRegistry.shared,
    sleep: (ms: number) => Promise<void> = ms => new Promise(done => setTimeout(done, ms))
  ) {
    this.registry = registry
    this.sleep = sleep
  }

  /**
   * Runs an operation with a `Retry` built from the shared registry and a timer.
   *
   * @deprecated Use `new Retry().run(...)`. Removed in 2.0.0.
   *
   * @typeParam T The operation's result.
   * @param operation The work to attempt. Must be safe to run more than once.
   * @param options Overrides for the resolved `delivery` defaults.
   * @returns Whatever the operation returned.
   * @throws The final failure, once the budget is spent or the failure is not retryable.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.3.1
   */
  public static async run<T>(operation: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
    return new Retry().run(operation, options)
  }

  /**
   * The default judgement on whether a failure is transient.
   *
   * @remarks
   * An abort or a timeout is not retryable: the caller's own timeout already
   * spent the budget it allowed.
   *
   * An `Error` with a numeric `status` is read as an HTTP failure, and retried
   * only for `429` and the `5xx` gateway family.
   *
   * Anything else is treated as a network failure and retried, which is the safe
   * reading — `fetch` rejects for DNS, TLS and connection resets, and all three
   * are worth a second look.
   *
   * Static, because the answer depends only on the thrown value.
   *
   * @param error The thrown value.
   * @returns `true` when another attempt is reasonable.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.3.1
   * @since 1.3.1
   */
  public static isRetryable(error: unknown): boolean {
    if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
      return false
    }

    const status = error instanceof Error ? (error as Error & { status?: unknown }).status : undefined

    if (typeof status === 'number') {
      return Retry.TRANSIENT_STATUS.has(status)
    }

    return true
  }

  /**
   * Runs an operation, retrying failures judged transient.
   *
   * @remarks
   * Backoff doubles: with the shipped defaults that is one attempt, 250 ms, a
   * second, 500 ms, a third. The last failure is rethrown unchanged, so the
   * caller sees the real cause rather than a wrapper. Attempt counts outside the
   * safe integer range use one attempt; negative or non-finite backoff uses zero. If exponential
   * backoff exceeds a finite delay, the last failure is rethrown without waiting.
   *
   * @typeParam T The operation's result.
   * @param operation The work to attempt. Must be safe to run more than once.
   * @param options Overrides for the resolved `delivery` defaults.
   * @returns Whatever the operation returned.
   * @throws The final failure, once the budget is spent or the failure is not retryable.
   * @throws {@link ConfigurationError} When `delivery` is not registered and
   *   either `attempts` or `backoffMs` was left to default.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public async run<T>(operation: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
    const delivery =
      options.attempts === undefined || options.backoffMs === undefined
        ? this.registry.resolve<DeliverySettings>('delivery')
        : undefined

    const requestedAttempts = Math.trunc(options.attempts ?? delivery.retries + 1)
    const attempts = Number.isSafeInteger(requestedAttempts) ? Math.max(requestedAttempts || 1, 1) : 1
    const requestedBackoffMs = options.backoffMs ?? delivery.retryBackoffMs
    const backoffMs = Number.isFinite(requestedBackoffMs) ? Math.max(requestedBackoffMs, 0) : 0
    const retryable = options.isRetryable ?? Retry.isRetryable
    const event = options.event ?? 'retry'

    let failure: unknown
    let delayMs = backoffMs

    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        return await operation()
      } catch (error) {
        failure = error

        if (attempt === attempts || !retryable(error)) {
          break
        }

        if (!Number.isFinite(delayMs)) {
          break
        }

        options.logger?.warn(
          event,
          {
            attempt,
            of: attempts,
            delayMs,
            error
          },
          `Attempt ${attempt} of ${attempts} failed, retrying in ${delayMs}ms`
        )

        await this.sleep(delayMs)
        delayMs *= 2
      }
    }

    throw failure
  }
}
