/**
 * Core
 */
import { Service } from '@/index'

/**
 * Types
 */
import type { APIResponse } from '@/index'

/**
 * The response contract business services are written against.
 *
 * `ok` and `fail` are `protected` on purpose — the envelope is built by the
 * service, never assembled at a call site — so the only way to exercise them is
 * through a subclass, which is also how every real consumer uses them.
 */
class ExampleService extends Service {
  public succeed<T>(message: string, data?: T): APIResponse {
    return data === undefined ? this.ok(message) : this.ok(message, data)
  }

  public refuse<T>(message: string, data?: T): APIResponse {
    return data === undefined ? this.fail(message) : this.fail(message, data)
  }
}

describe('Service', () => {
  const service = new ExampleService()

  it('marks an ok envelope successful', () => {
    const message = 'created'
    const data = {
      id: 1
    }
    const expected: APIResponse = {
      message: 'created',
      success: true,
      data: {
        id: 1
      }
    }

    const response = service.succeed(message, data)

    expect(response).toEqual(expected)
  })

  it('marks a fail envelope unsuccessful', () => {
    const message = 'not found'
    const expected: APIResponse = {
      message: 'not found',
      success: false,
      data: null
    }

    const response = service.refuse(message)

    expect(response).toEqual(expected)
  })

  /*
   * `data` defaults to null rather than being omitted, so the key is always
   * present. A consumer reading `response.data` never has to distinguish
   * "absent" from "explicitly nothing".
   */
  it('always carries a data key, defaulting to null', () => {
    const message = 'done'
    const expectedKeys = ['data', 'message', 'success']

    const response = service.succeed(message)
    const keys = Object.keys(response).sort()

    expect(response.data).toBeNull()
    expect(keys).toEqual(expectedKeys)
  })

  it('carries a payload on failure too', () => {
    const message = 'invalid'
    const data = {
      field: 'title'
    }
    const expected: APIResponse = {
      message: 'invalid',
      success: false,
      data: {
        field: 'title'
      }
    }

    const response = service.refuse(message, data)

    expect(response).toEqual(expected)
  })

  it('preserves falsy payloads rather than replacing them with null', () => {
    const count = 0
    const list: never[] = []
    const flag = false

    const counted = service.succeed('counted', count)
    const listed = service.succeed('listed', list)
    const flagged = service.succeed('flagged', flag)

    expect(counted.data).toBe(0)
    expect(listed.data).toEqual(list)
    expect(flagged.data).toBe(false)
  })
})
