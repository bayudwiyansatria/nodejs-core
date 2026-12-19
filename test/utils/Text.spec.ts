/**
 * Utilities
 */
import { Text } from '@/index'

describe('Text.truncate', () => {
  it('leaves a string shorter than the cap untouched', () => {
    const text = 'abc'
    const cap = 10
    const expected = 'abc'

    const truncated = Text.truncate(text, cap)

    expect(truncated).toBe(expected)
  })

  it('leaves a string exactly at the cap untouched', () => {
    const text = 'abcde'
    const cap = 5
    const expected = 'abcde'

    const truncated = Text.truncate(text, cap)

    expect(truncated).toBe(expected)
  })

  it('cuts a string longer than the cap down to it', () => {
    const text = 'abcdefgh'
    const cap = 5
    const expected = 'abcde'

    const truncated = Text.truncate(text, cap)

    expect(truncated).toBe(expected)
  })

  it('treats a zero cap as producing nothing', () => {
    const text = 'abc'
    const cap = 0
    const expected = ''

    const truncated = Text.truncate(text, cap)

    expect(truncated).toBe(expected)
  })

  it('substitutes an empty string for a nullish value', () => {
    const undefinedText = undefined as unknown as string
    const nullText = null as unknown as string
    const cap = 5
    const expected = ''

    const fromUndefined = Text.truncate(undefinedText, cap)
    const fromNull = Text.truncate(nullText, cap)

    expect(fromUndefined).toBe(expected)
    expect(fromNull).toBe(expected)
  })
})

describe('Text.trim', () => {
  it('removes surrounding whitespace', () => {
    const text = '  padded  '
    const expected = 'padded'

    const trimmed = Text.trim(text)

    expect(trimmed).toBe(expected)
  })

  it('leaves interior whitespace alone', () => {
    const text = '  two words  '
    const expected = 'two words'

    const trimmed = Text.trim(text)

    expect(trimmed).toBe(expected)
  })

  it('returns an empty string for nullish input', () => {
    const expected = ''

    const fromUndefined = Text.trim(undefined)
    const fromNull = Text.trim(null)

    expect(fromUndefined).toBe(expected)
    expect(fromNull).toBe(expected)
  })
})

describe('Text.isBlank', () => {
  it('treats an empty string as blank', () => {
    const text = ''

    const blank = Text.isBlank(text)

    expect(blank).toBe(true)
  })

  it('treats whitespace-only input as blank', () => {
    const text = '   \t\n '

    const blank = Text.isBlank(text)

    expect(blank).toBe(true)
  })

  it('treats nullish input as blank', () => {
    const fromUndefined = Text.isBlank(undefined)
    const fromNull = Text.isBlank(null)

    expect(fromUndefined).toBe(true)
    expect(fromNull).toBe(true)
  })

  it('does not treat a padded value as blank', () => {
    const text = '  x  '

    const blank = Text.isBlank(text)

    expect(blank).toBe(false)
  })
})
