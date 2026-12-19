/**
 * Utilities
 */
import { Json } from '@/index'

type Quote = {
  symbol: string
}

describe('Json.parse', () => {
  it('parses an object', () => {
    const text = '{"symbol":"BBCA"}'
    const expected: Quote = {
      symbol: 'BBCA'
    }

    const parsed = Json.parse<Quote>(text)

    expect(parsed).toEqual(expected)
  })

  it('parses an array', () => {
    const text = '[1,2,3]'
    const expected = [1, 2, 3]

    const parsed = Json.parse<number[]>(text)

    expect(parsed).toEqual(expected)
  })

  it('answers null for malformed syntax rather than throwing', () => {
    const text = '{"symbol":'

    const parsed = Json.parse(text)

    expect(parsed).toBeNull()
  })

  it('answers null for an empty body', () => {
    const text = ''

    const parsed = Json.parse(text)

    expect(parsed).toBeNull()
  })

  it('answers null for a bare null literal', () => {
    const text = 'null'

    const parsed = Json.parse(text)

    expect(parsed).toBeNull()
  })

  it('preserves a falsy primitive that is still a value', () => {
    const zeroText = '0'
    const falseText = 'false'

    const zero = Json.parse<number>(zeroText)
    const no = Json.parse<boolean>(falseText)

    expect(zero).toBe(0)
    expect(no).toBe(false)
  })
})
