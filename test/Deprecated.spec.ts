/**
 * Core
 */
import { ConfigurationRegistry, configure, resolve, Retry } from '@/index'

/**
 * Constants
 */
import { SystemDefaults, systemDefaults } from '@/index'

/**
 * Security
 */
import { ApiTokenVerifier, Redactor, redact, SafeComparison, timingSafeEqual } from '@/index'

/**
 * Utilities
 */
import { Signature, Time } from '@/index'

/**
 * The names deprecated in 1.4.0 keep behaving exactly as their replacements until 2.0.0 removes them.
 *
 * @remarks
 * Consumers importing `configure`, `systemDefaults`, `timingSafeEqual`, `resolve` and `redact` keep the same
 * behaviour until they migrate to the class forms.
 */
describe('deprecated names', () => {
  it('systemDefaults is SystemDefaults.value', () => {
    expect(systemDefaults).toBe(SystemDefaults.value)
  })

  it('configure and resolve go through ConfigurationRegistry', () => {
    const defaults = {
      example: {
        a: 1,
        b: 2
      }
    }
    const overrides = {
      example: {
        b: 3
      }
    }
    const expected = {
      a: 1,
      b: 3
    }

    configure(defaults, overrides)

    const resolved = resolve('example')
    const resolvedByClass = ConfigurationRegistry.resolve('example')

    expect(resolved).toEqual(expected)
    expect(resolvedByClass).toEqual(expected)
  })

  it('redact and timingSafeEqual answer as their classes do', () => {
    const value = {
      apiKey: 'abc',
      provider: 'telegram'
    }
    const depth = 6
    const text = 'a'
    const otherText = 'b'

    const redacted = redact(value)
    const redactedByClass = Redactor.redact(value)
    const redactedFromDepth = redact(value, depth)
    const redactedFromDepthByClass = Redactor.redact(value, depth)
    const same = timingSafeEqual(text, text)
    const sameByClass = SafeComparison.equals(text, text)
    const different = timingSafeEqual(text, otherText)

    expect(redacted).toEqual(redactedByClass)
    expect(redactedFromDepth).toEqual(redactedFromDepthByClass)
    expect(same).toBe(sameByClass)
    expect(different).toBe(false)
  })
})

/**
 * The statics deprecated in 1.5.2 delegate to their instance forms until 2.0.0 removes them.
 *
 * @remarks
 * Consumers built against 1.5.1 call these statics; adopting 1.5.2 must change nothing until they move to instances.
 */
describe('statics deprecated in 1.5.2', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('ConfigurationRegistry statics read and write the shared registry', () => {
    const defaults = {
      example: {
        a: 1
      }
    }
    const overrides = {
      example: {
        a: 2
      }
    }
    const expectedDefaults = {
      example: {
        a: 1
      }
    }
    const expectedOverrides = {}
    const expectedBefore = {
      a: 1
    }
    const expectedAfter = {
      a: 2
    }

    ConfigurationRegistry.configure(defaults)

    const before = ConfigurationRegistry.shared.resolve('example')
    const registeredDefaults = ConfigurationRegistry.defaults
    const registeredOverrides = ConfigurationRegistry.overrides

    ConfigurationRegistry.overrides = overrides

    const after = ConfigurationRegistry.resolve('example')
    const afterShared = ConfigurationRegistry.shared.resolve('example')

    expect(before).toEqual(expectedBefore)
    expect(registeredDefaults).toEqual(expectedDefaults)
    expect(registeredOverrides).toEqual(expectedOverrides)
    expect(after).toEqual(expectedAfter)
    expect(afterShared).toEqual(expectedAfter)
  })

  it('Retry.run runs the operation as an instance does', async () => {
    const outcome = 'done'
    const operation = async () => outcome
    const options = {
      attempts: 1,
      backoffMs: 0
    }

    const result = await Retry.run(operation, options)

    expect(result).toBe(outcome)
  })

  it('Signature statics sign and verify as an instance does', async () => {
    const secret = 'secret'
    const scope = 'scope'
    const value = 'value'

    const token = await Signature.sign(secret, scope, value)
    const instanceToken = await new Signature().sign(secret, scope, value)
    const verified = await Signature.verify(secret, scope, value, token)

    expect(token).toBe(instanceToken)
    expect(verified).toBe(true)
  })

  it('ApiTokenVerifier statics refuse what an instance refuses', async () => {
    const options = {
      issuer: 'https://account.example',
      audience: 'example-api'
    }
    const keys = {
      key: async () => null
    }
    const malformed = 'not.a.token'
    const secret = 'secret'

    const verified = await ApiTokenVerifier.verify(malformed, secret, options)
    const verifiedWithKeys = await ApiTokenVerifier.verifyWithKeys(undefined, keys, options)

    expect(verified).toBeNull()
    expect(verifiedWithKeys).toBeNull()
  })

  it('Time statics read the same clock', () => {
    const now = 1_000
    const start = 400
    const expectedElapsed = 600
    const expectedStamp = '1970-01-01T00:00:01.000Z'

    jest.spyOn(Date, 'now').mockReturnValue(now)

    const read = Time.now()
    const elapsed = Time.since(start)
    const stamp = Time.nowIso()
    const unparseable = Number.isNaN(Date.parse(stamp))

    expect(read).toBe(now)
    expect(elapsed).toBe(expectedElapsed)
    expect(stamp).toBe(expectedStamp)
    expect(unparseable).toBe(false)
  })
})
