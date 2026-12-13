/**
 * @class
 *
 * Clock helpers used by the framework layer.
 *
 * @remarks
 * One place that reads the clock, so timestamps agree across a request: the
 * logger stamps every line, the middleware measures duration, and a service
 * records when a row was written. Some runtimes freeze `Date.now()` between I/O operations, so a duration
 * measured across an `await` is wall-clock time around the I/O rather than CPU
 * time.
 *
 * An instance, because the clock is the dependency a test most often needs to control: a class that stamps or
 * measures takes a `Time` in its constructor, defaulting to `new Time()`, and a test passes one that answers a fixed
 * instant. Until 1.5.2 these were static methods, which remain as deprecated aliases until 2.0.0.
 *
 * @example
 * ```ts
 * const clock = new Time()
 * const start = clock.now()
 *
 * await handler()
 * log.info('done', {
 *   durationMs: clock.since(start),
 *   at: clock.nowIso()
 * })
 * ```
 *
 * @author Bayu Dwiyan Satria
 * @version 1.5.2
 * @since 1.0.0
 */
export class Time {
  /**
   * Reads the current time in epoch milliseconds.
   *
   * @deprecated Use `new Time().now()`. Removed in 2.0.0.
   *
   * @returns Milliseconds since the epoch.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.0.0
   */
  public static now(): number {
    return new Time().now()
  }

  /**
   * Reads the current time as an ISO 8601 string.
   *
   * @deprecated Use `new Time().nowIso()`. Removed in 2.0.0.
   *
   * @returns The timestamp, e.g. `2026-07-26T09:12:44.031Z`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.0.0
   */
  public static nowIso(): string {
    return new Time().nowIso()
  }

  /**
   * Measures how long has passed since a mark taken with {@link Time#now}.
   *
   * @deprecated Use `new Time().since(...)`. Removed in 2.0.0.
   *
   * @param start The earlier mark, in epoch milliseconds.
   * @returns Elapsed milliseconds, never negative.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.0.0
   */
  public static since(start: number): number {
    return new Time().since(start)
  }

  /**
   * Reads the current time in epoch milliseconds.
   *
   * @returns Milliseconds since the epoch.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public now(): number {
    return Date.now()
  }

  /**
   * Reads the current time as an ISO 8601 string.
   *
   * @returns The timestamp, e.g. `2026-07-26T09:12:44.031Z`.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public nowIso(): string {
    return new Date(this.now()).toISOString()
  }

  /**
   * Measures how long has passed since a mark taken with {@link Time#now}.
   *
   * @remarks
   * Reads the clock through {@link Time#now}, so a test that replaces `now` controls this too.
   *
   * @param start The earlier mark, in epoch milliseconds.
   * @returns Elapsed milliseconds, never negative.
   *
   * @author Bayu Dwiyan Satria
   * @version 1.5.2
   * @since 1.5.2
   */
  public since(start: number): number {
    const elapsed = this.now() - start

    return elapsed > 0 ? elapsed : 0
  }
}
