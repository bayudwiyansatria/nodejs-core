/**
 * Utilities
 */
import { List } from '@/index'

describe('List.chunk', () => {
  it('splits an exact multiple into equal runs', () => {
    const values = [1, 2, 3, 4]
    const size = 2
    const expected = [
      [1, 2],
      [3, 4]
    ]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })

  it('leaves the remainder in a shorter final run', () => {
    const values = [1, 2, 3, 4, 5]
    const size = 2
    const expected = [[1, 2], [3, 4], [5]]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })

  it('returns one run when the size covers everything', () => {
    const values = [1, 2, 3]
    const size = 10
    const expected = [[1, 2, 3]]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })

  it('returns nothing for an empty list', () => {
    const values: number[] = []
    const size = 3
    const expectedBatches: number[][] = []

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expectedBatches)
  })

  it('does not modify the input', () => {
    const values = [1, 2, 3]
    const size = 2
    const expected = [1, 2, 3]

    List.chunk(values, size)

    expect(values).toEqual(expected)
  })

  it('treats a zero size as one rather than looping forever', () => {
    const values = [1, 2, 3]
    const size = 0
    const expected = [[1], [2], [3]]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })

  it('treats a negative size as one', () => {
    const values = [1, 2]
    const size = -5
    const expected = [[1], [2]]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })

  it('treats a non-numeric size as one', () => {
    const values = [1, 2]
    const size = Number.NaN
    const expected = [[1], [2]]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })

  it('treats an infinite size as one', () => {
    const values = [1, 2]
    const size = Number.POSITIVE_INFINITY
    const expected = [[1], [2]]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })

  it('truncates a fractional size rather than slicing at drifting boundaries', () => {
    const values = [1, 2, 3, 4, 5]
    const size = 2.9
    const expected = [[1, 2], [3, 4], [5]]

    const batches = List.chunk(values, size)

    expect(batches).toEqual(expected)
  })
})
