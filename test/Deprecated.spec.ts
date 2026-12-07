import {
  ConfigurationRegistry,
  configure,
  Redactor,
  redact,
  resolve,
  SafeComparison,
  SystemDefaults,
  systemDefaults,
  timingSafeEqual
} from '../src/index'

/**
 * The names deprecated in 1.4.0 keep behaving exactly as their replacements until 2.0.0 removes them.
 *
 * @remarks
 * Every Worker imports `configure`, `systemDefaults` and `timingSafeEqual`, and some `resolve` and `redact`; adopting
 * 1.4.0 must change nothing until a Worker moves to the class forms.
 */
describe('deprecated names', () => {
  it('systemDefaults is SystemDefaults.value', () => {
    expect(systemDefaults).toBe(SystemDefaults.value)
  })

  it('configure and resolve go through ConfigurationRegistry', () => {
    configure({ example: { a: 1, b: 2 } }, { example: { b: 3 } })

    expect(resolve('example')).toEqual({ a: 1, b: 3 })
    expect(ConfigurationRegistry.resolve('example')).toEqual({ a: 1, b: 3 })
  })

  it('redact and timingSafeEqual answer as their classes do', () => {
    const value = { apiKey: 'abc', provider: 'telegram' }

    expect(redact(value)).toEqual(Redactor.redact(value))
    expect(redact(value, 6)).toEqual(Redactor.redact(value, 6))
    expect(timingSafeEqual('a', 'a')).toBe(SafeComparison.equals('a', 'a'))
    expect(timingSafeEqual('a', 'b')).toBe(false)
  })
})
