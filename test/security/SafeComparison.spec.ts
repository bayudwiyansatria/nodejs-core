/**
 * Security
 */
import { SafeComparison } from '@/index'

describe('timingSafeEqual', () => {
  it('accepts identical strings', () => {
    const secret = 's3cr3t'
    const candidate = 's3cr3t'

    const equal = SafeComparison.equals(secret, candidate)

    expect(equal).toBe(true)
  })

  it('rejects strings differing only in the last character', () => {
    const secret = 's3cr3t'
    const candidate = 's3cr3u'

    const equal = SafeComparison.equals(secret, candidate)

    expect(equal).toBe(false)
  })

  it('rejects strings differing only in the first character', () => {
    const secret = 's3cr3t'
    const candidate = 'S3cr3t'

    const equal = SafeComparison.equals(secret, candidate)

    expect(equal).toBe(false)
  })

  it('rejects a prefix of the expected value', () => {
    const secret = 's3cr3t'
    const candidate = 's3cr3'

    const equal = SafeComparison.equals(secret, candidate)

    expect(equal).toBe(false)
  })

  it('rejects a value the expected one is a prefix of', () => {
    const secret = 's3cr3'
    const candidate = 's3cr3t'

    const equal = SafeComparison.equals(secret, candidate)

    expect(equal).toBe(false)
  })

  it('accepts two empty strings', () => {
    const secret = ''
    const candidate = ''

    const equal = SafeComparison.equals(secret, candidate)

    expect(equal).toBe(true)
  })

  it('rejects an empty candidate against a real secret', () => {
    const candidate = ''
    const secret = 's3cr3t'

    const equal = SafeComparison.equals(candidate, secret)

    expect(equal).toBe(false)
  })

  /*
   * Comparison is over UTF-8 bytes, not UTF-16 code units, so a multi-byte
   * character must compare by its encoded form. Two strings of equal `.length`
   * but different byte length are the case a naive index-wise loop gets wrong.
   */
  it('compares multi-byte characters by their encoded bytes', () => {
    const accented = 'café'
    const plain = 'cafe'

    const same = SafeComparison.equals(accented, accented)
    const different = SafeComparison.equals(accented, plain)

    expect(same).toBe(true)
    expect(different).toBe(false)
  })

  it('rejects equal-length strings whose byte lengths differ', () => {
    const accented = 'é'
    const plain = 'e'

    const equal = SafeComparison.equals(accented, plain)

    expect(accented.length).toBe(plain.length)
    expect(equal).toBe(false)
  })
})
