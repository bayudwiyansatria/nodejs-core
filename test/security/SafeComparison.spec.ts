import { SafeComparison } from '../../src/index'

describe('timingSafeEqual', () => {
  it('accepts identical strings', () => {
    expect(SafeComparison.equals('s3cr3t', 's3cr3t')).toBe(true)
  })

  it('rejects strings differing only in the last character', () => {
    expect(SafeComparison.equals('s3cr3t', 's3cr3u')).toBe(false)
  })

  it('rejects strings differing only in the first character', () => {
    expect(SafeComparison.equals('s3cr3t', 'S3cr3t')).toBe(false)
  })

  it('rejects a prefix of the expected value', () => {
    expect(SafeComparison.equals('s3cr3t', 's3cr3')).toBe(false)
  })

  it('rejects a value the expected one is a prefix of', () => {
    expect(SafeComparison.equals('s3cr3', 's3cr3t')).toBe(false)
  })

  it('accepts two empty strings', () => {
    expect(SafeComparison.equals('', '')).toBe(true)
  })

  it('rejects an empty candidate against a real secret', () => {
    expect(SafeComparison.equals('', 's3cr3t')).toBe(false)
  })

  /*
   * Comparison is over UTF-8 bytes, not UTF-16 code units, so a multi-byte
   * character must compare by its encoded form. Two strings of equal `.length`
   * but different byte length are the case a naive index-wise loop gets wrong.
   */
  it('compares multi-byte characters by their encoded bytes', () => {
    expect(SafeComparison.equals('café', 'café')).toBe(true)
    expect(SafeComparison.equals('café', 'cafe')).toBe(false)
  })

  it('rejects equal-length strings whose byte lengths differ', () => {
    expect('é'.length).toBe('e'.length)
    expect(SafeComparison.equals('é', 'e')).toBe(false)
  })
})
