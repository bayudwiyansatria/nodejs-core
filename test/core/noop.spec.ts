/**
 * Core
 */
import { NoopCacheStore, NoopMessageQueue, NoopRateLimiter, NoopTelemetrySink } from '@/index'

describe('NoopCacheStore', () => {
  const cache = new NoopCacheStore()

  it('reports itself unavailable', () => {
    const available = cache.isAvailable()

    expect(available).toBe(false)
  })

  it('reads as a permanent miss', async () => {
    const value = await cache.get()

    expect(value).toBeNull()
  })

  it('drops writes without throwing', async () => {
    const written = await cache.set()
    const removed = await cache.remove()

    expect(written).toBeUndefined()
    expect(removed).toBeUndefined()
  })

  it('has no keys', async () => {
    const expectedKeys: string[] = []

    const keys = await cache.keys()

    expect(keys).toEqual(expectedKeys)
  })

  /*
   * The load-bearing one. `remember` is the read-through helper callers use
   * instead of get-then-set, so with no cache it must still return the loaded
   * value — otherwise an unprovisioned cache turns every read into a null.
   */
  it('still returns the loaded value from remember', async () => {
    const key = 'key'
    const load = async () => 'loaded'
    const expected = 'loaded'

    const remembered = await cache.remember(null, key, load)

    expect(remembered).toBe(expected)
  })

  it('calls the loader on every remember, since nothing is retained', async () => {
    const key = 'key'
    const load = jest.fn(async () => 'loaded')

    await cache.remember(null, key, load)
    await cache.remember(null, key, load)

    expect(load).toHaveBeenCalledTimes(2)
  })
})

describe('NoopRateLimiter', () => {
  it('reports itself unavailable', () => {
    const limiter = new NoopRateLimiter()

    const available = limiter.isAvailable()

    expect(available).toBe(false)
  })

  /*
   * Fails open by default: an unconfigured limiter should degrade to no limit
   * rather than to no service.
   */
  it('admits every request by default', async () => {
    const limiter = new NoopRateLimiter()

    const admitted = await limiter.admit()

    expect(admitted).toBe(true)
  })

  it('can be constructed closed, to refuse instead', async () => {
    const open = false
    const limiter = new NoopRateLimiter(open)

    const admitted = await limiter.admit()

    expect(admitted).toBe(false)
  })
})

describe('NoopMessageQueue', () => {
  const queue = new NoopMessageQueue()

  it('reports itself unavailable', () => {
    const available = queue.isAvailable()

    expect(available).toBe(false)
  })

  /*
   * Reports `false` rather than throwing or lying: the message really was not
   * enqueued, and a caller that must know can act on the answer.
   */
  it('reports that nothing was enqueued', async () => {
    const enqueued = await queue.enqueue()
    const enqueuedAll = await queue.enqueueAll()

    expect(enqueued).toBe(false)
    expect(enqueuedAll).toBe(false)
  })
})

describe('NoopTelemetrySink', () => {
  const sink = new NoopTelemetrySink()

  it('reports itself unavailable', () => {
    const available = sink.isAvailable()

    expect(available).toBe(false)
  })

  it('reports that nothing was recorded', () => {
    const requestRecorded = sink.request()
    const eventRecorded = sink.event()

    expect(requestRecorded).toBe(false)
    expect(eventRecorded).toBe(false)
  })
})
