/**
 * Core
 */
import { ConfigurationRegistry, Retry } from '@/index'

/**
 * Constants
 */
import { SystemDefaults } from '@/index'

/**
 * Types
 */
import type { Logger } from '@/index'

/**
 * A failure shaped like an HTTP client's, without depending on one.
 *
 * @param status The response status it carries.
 * @returns An `Error` with a numeric `status`, which is all the default judgement reads.
 */
const httpFailure = (status: number): Error =>
  Object.assign(new Error(`status ${status}`), {
    status
  })

describe('Retry#run', () => {
  beforeEach(() => {
    ConfigurationRegistry.shared.configure({
      ...SystemDefaults.value
    })
  })

  it('returns the first success without retrying', async () => {
    const outcome = 'done'
    const operation = jest.fn().mockResolvedValue(outcome)
    const options = {
      backoffMs: 0
    }

    const result = await new Retry().run(operation, options)

    expect(result).toBe(outcome)
    expect(operation).toHaveBeenCalledTimes(1)
  })

  it('retries a transient failure and returns the eventual success', async () => {
    const outcome = 'done'
    const operation = jest.fn().mockRejectedValueOnce(httpFailure(503)).mockResolvedValue(outcome)
    const options = {
      backoffMs: 0
    }

    const result = await new Retry().run(operation, options)

    expect(result).toBe(outcome)
    expect(operation).toHaveBeenCalledTimes(2)
  })

  it('stops at the requested attempt count and rethrows the last failure unchanged', async () => {
    const failure = httpFailure(503)
    const operation = jest.fn().mockRejectedValue(failure)
    const options = {
      attempts: 3,
      backoffMs: 0
    }

    const run = new Retry().run(operation, options)

    await expect(run).rejects.toBe(failure)
    expect(operation).toHaveBeenCalledTimes(3)
  })

  it('defaults the attempt count to delivery.retries plus the first attempt', async () => {
    const defaults = {
      ...SystemDefaults.value
    }
    const overrides = {
      delivery: {
        retries: 1,
        retryBackoffMs: 0
      }
    }
    const operation = jest.fn().mockRejectedValue(httpFailure(503))

    ConfigurationRegistry.shared.configure(defaults, overrides)

    const run = new Retry().run(operation)

    await expect(run).rejects.toThrow('status 503')
    expect(operation).toHaveBeenCalledTimes(2)
  })

  it('fails immediately on a non-retryable failure, without spending the budget', async () => {
    const operation = jest.fn().mockRejectedValue(httpFailure(404))
    const options = {
      attempts: 3,
      backoffMs: 0
    }

    const run = new Retry().run(operation, options)

    await expect(run).rejects.toThrow('status 404')
    expect(operation).toHaveBeenCalledTimes(1)
  })

  it('honours the caller judgement over the default', async () => {
    const operation = jest.fn().mockRejectedValue(httpFailure(503))
    const options = {
      attempts: 3,
      backoffMs: 0,
      isRetryable: () => false
    }

    const run = new Retry().run(operation, options)

    await expect(run).rejects.toThrow()
    expect(operation).toHaveBeenCalledTimes(1)
  })

  const unusableAttempts = [0, -2, Number.NaN, Infinity, -Infinity]

  it.each(unusableAttempts)('runs once when asked for %p attempts', async attempts => {
    const outcome = 'done'
    const operation = jest.fn().mockResolvedValue(outcome)
    const options = {
      attempts,
      backoffMs: 0
    }

    const result = await new Retry().run(operation, options)

    expect(result).toBe(outcome)
    expect(operation).toHaveBeenCalledTimes(1)
  })

  it('does not need configure() when both defaults are overridden', async () => {
    const nothing = {}
    const outcome = 'done'
    const operation = jest.fn().mockResolvedValue(outcome)
    const options = {
      attempts: 2,
      backoffMs: 0
    }

    ConfigurationRegistry.shared.configure(nothing)

    const result = await new Retry().run(operation, options)

    expect(result).toBe(outcome)
  })

  it('reads delivery from its own registry and waits through the sleep it was given', async () => {
    const registry = new ConfigurationRegistry()
    const sleep = jest.fn().mockResolvedValue(undefined)
    const outcome = 'done'
    const operation = jest.fn().mockRejectedValueOnce(httpFailure(503)).mockResolvedValue(outcome)
    const defaults = {
      delivery: {
        retries: 1,
        retryBackoffMs: 40
      }
    }
    const expectedBackoffMs = 40

    registry.configure(defaults)

    const result = await new Retry(registry, sleep).run(operation)

    expect(result).toBe(outcome)
    expect(operation).toHaveBeenCalledTimes(2)
    expect(sleep).toHaveBeenCalledWith(expectedBackoffMs)
  })

  it('doubles the backoff and logs each re-attempt under the named event', async () => {
    const warn = jest.fn()
    const logger = {
      warn
    } as unknown as Logger
    const sleep = jest.fn().mockResolvedValue(undefined)
    const failure = httpFailure(503)
    const operation = jest.fn().mockRejectedValue(failure)
    const options = {
      attempts: 3,
      backoffMs: 100,
      logger,
      event: 'rates.retry'
    }
    const expectedReattempts = [
      ['rates.retry', 1, 100],
      ['rates.retry', 2, 200]
    ]
    const expectedDelays = [100, 200]
    const retry = new Retry(ConfigurationRegistry.shared, sleep)

    const run = retry.run(operation, options)
    const caught = await run.catch(error => error)
    const reattempts = warn.mock.calls.map(([event, data]) => [event, data.attempt, data.delayMs])
    const delays = sleep.mock.calls.map(([ms]) => ms)

    expect(caught).toBe(failure)
    expect(operation).toHaveBeenCalledTimes(3)
    expect(reattempts).toEqual(expectedReattempts)
    expect(delays).toEqual(expectedDelays)
  })
})

describe('finite retry settings', () => {
  const unusableBudgets = [Infinity, -Infinity, Number.NaN, Number.MAX_VALUE, Number.MAX_SAFE_INTEGER + 1]
  const unusableBackoffs = [Infinity, -Infinity, Number.NaN, -5]

  it.each(unusableBudgets)('stops after one failed attempt for the explicit budget %p', async attempts => {
    const failure = httpFailure(503)
    const cutoff = new Error('An invalid budget must not reach a wait')
    const sleep = jest.fn().mockRejectedValue(cutoff)
    const operation = jest.fn().mockRejectedValue(failure)
    const registry = new ConfigurationRegistry()
    const retry = new Retry(registry, sleep)
    const options = {
      attempts,
      backoffMs: 0
    }

    const run = retry.run(operation, options)

    await expect(run).rejects.toBe(failure)
    expect(operation).toHaveBeenCalledTimes(1)
    expect(sleep).not.toHaveBeenCalled()
  })

  it.each(unusableBudgets)('stops after one failed attempt for the configured budget %p', async retries => {
    const failure = httpFailure(503)
    const cutoff = new Error('An invalid budget must not reach a wait')
    const sleep = jest.fn().mockRejectedValue(cutoff)
    const operation = jest.fn().mockRejectedValue(failure)
    const defaults = {
      delivery: {
        retries,
        retryBackoffMs: 0
      }
    }
    const registry = new ConfigurationRegistry(defaults)
    const retry = new Retry(registry, sleep)

    const run = retry.run(operation)

    await expect(run).rejects.toBe(failure)
    expect(operation).toHaveBeenCalledTimes(1)
    expect(sleep).not.toHaveBeenCalled()
  })

  it.each(unusableBackoffs)('uses a zero wait for the backoff %p', async backoffMs => {
    const outcome = 'done'
    const operation = jest.fn().mockRejectedValueOnce(httpFailure(503)).mockResolvedValue(outcome)
    const sleep = jest.fn().mockResolvedValue(undefined)
    const retry = new Retry(new ConfigurationRegistry(), sleep)
    const options = {
      attempts: 2,
      backoffMs
    }

    const result = await retry.run(operation, options)

    expect(result).toBe(outcome)
    expect(operation).toHaveBeenCalledTimes(2)
    expect(sleep).toHaveBeenCalledWith(0)
  })

  it('keeps zero waits finite throughout a large finite attempt budget', async () => {
    const failure = httpFailure(503)
    const operation = jest.fn().mockRejectedValue(failure)
    const sleep = jest.fn().mockResolvedValue(undefined)
    const retry = new Retry(new ConfigurationRegistry(), sleep)
    const attempts = 1026
    const expectedWaits = attempts - 1
    const options = {
      attempts,
      backoffMs: 0
    }

    const run = retry.run(operation, options)

    await expect(run).rejects.toBe(failure)
    expect(operation).toHaveBeenCalledTimes(attempts)
    expect(sleep).toHaveBeenCalledTimes(expectedWaits)
    expect(sleep).toHaveBeenLastCalledWith(0)
  })

  it('rethrows the last failure before exponential backoff overflows', async () => {
    const firstFailure = httpFailure(503)
    const lastFailure = httpFailure(502)
    const operation = jest.fn().mockRejectedValueOnce(firstFailure).mockRejectedValue(lastFailure)
    const sleep = jest.fn().mockResolvedValue(undefined)
    const retry = new Retry(new ConfigurationRegistry(), sleep)
    const backoffMs = Number.MAX_VALUE
    const options = {
      attempts: 3,
      backoffMs
    }

    const run = retry.run(operation, options)

    await expect(run).rejects.toBe(lastFailure)
    expect(operation).toHaveBeenCalledTimes(2)
    expect(sleep).toHaveBeenCalledTimes(1)
    expect(sleep).toHaveBeenCalledWith(backoffMs)
  })
})

describe('Retry.isRetryable', () => {
  const transientStatuses = [429, 500, 502, 503, 504]

  it.each(transientStatuses)('retries transient HTTP status %i', status => {
    const failure = httpFailure(status)

    const retryable = Retry.isRetryable(failure)

    expect(retryable).toBe(true)
  })

  const permanentStatuses = [400, 401, 403, 404, 422]

  it.each(permanentStatuses)('does not retry non-transient HTTP status %i', status => {
    const failure = httpFailure(status)

    const retryable = Retry.isRetryable(failure)

    expect(retryable).toBe(false)
  })

  const cancellations = ['AbortError', 'TimeoutError']

  it.each(cancellations)('does not retry %s', name => {
    const aborted = new Error('The operation was aborted')

    aborted.name = name

    const retryable = Retry.isRetryable(aborted)

    expect(retryable).toBe(false)
  })

  it('retries a network failure without an HTTP status', () => {
    const failure = new TypeError('fetch failed')

    const retryable = Retry.isRetryable(failure)

    expect(retryable).toBe(true)
  })

  it('retries a thrown value that is not an Error', () => {
    const thrown = 'socket hang up'

    const retryable = Retry.isRetryable(thrown)

    expect(retryable).toBe(true)
  })

  it('ignores a status that is not a number', () => {
    const failure = Object.assign(new Error('odd'), {
      status: '404'
    })

    const retryable = Retry.isRetryable(failure)

    expect(retryable).toBe(true)
  })
})
