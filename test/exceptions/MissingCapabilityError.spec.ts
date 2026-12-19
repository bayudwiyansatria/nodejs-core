/**
 * Exceptions
 */
import { MissingCapabilityError } from '@/index'

describe('MissingCapabilityError', () => {
  it('is an Error', () => {
    const capability = 'cache'

    const error = new MissingCapabilityError(capability)

    expect(error).toBeInstanceOf(Error)
  })

  it('reports its own name', () => {
    const capability = 'cache'
    const expected = 'MissingCapabilityError'

    const error = new MissingCapabilityError(capability)

    expect(error.name).toBe(expected)
  })

  it('names the capability that could not be resolved', () => {
    const capability = 'cache'
    const expected = 'cache'

    const error = new MissingCapabilityError(capability)

    expect(error.capability).toBe(expected)
  })

  it('builds a message naming the capability when none is given', () => {
    const capability = 'cache'

    const error = new MissingCapabilityError(capability)

    expect(error.message).toContain(capability)
  })

  it('takes a caller-supplied message verbatim', () => {
    const capability = 'cache'
    const message = 'No cache is configured for this deployment.'

    const error = new MissingCapabilityError(capability, message)

    expect(error.message).toBe(message)
    expect(error.capability).toBe(capability)
  })

  /*
   * The property an adapter package relies on: its own subclass, defined in a
   * different package, must still be catchable as this one. That only holds
   * while a single copy of this package is loaded — which is why the adapter's
   * bundler has to treat it as external.
   */
  it('is catchable as the base from a subclass defined elsewhere', () => {
    class MissingResourceError extends MissingCapabilityError {
      constructor(resource: string) {
        super(resource, `Missing resource '${resource}'.`)
        this.name = 'MissingResourceError'
      }
    }

    const resource = 'cache'
    const expectedName = 'MissingResourceError'

    const error = new MissingResourceError(resource)

    expect(error).toBeInstanceOf(MissingCapabilityError)
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe(expectedName)
    expect(error.capability).toBe(resource)
  })
})
