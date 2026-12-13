import { Time } from '../../src/index'

const clock = new Time()

describe('Time#since', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  it('reports the elapsed milliseconds', () => {
    const startedAt = 1_000
    const endedAt = 1_250
    const expected = 250

    jest.spyOn(Date, 'now').mockReturnValue(startedAt)
    const start = clock.now()

    jest.spyOn(Date, 'now').mockReturnValue(endedAt)

    const elapsed = clock.since(start)

    expect(elapsed).toBe(expected)
  })

  it('clamps to zero when the clock steps backwards', () => {
    const startedAt = 1_000
    const endedAt = 900
    const expected = 0

    jest.spyOn(Date, 'now').mockReturnValue(startedAt)
    const start = clock.now()

    jest.spyOn(Date, 'now').mockReturnValue(endedAt)

    const elapsed = clock.since(start)

    expect(elapsed).toBe(expected)
  })

  it('reports zero for an instantaneous span', () => {
    const instant = 1_000
    const expected = 0

    jest.spyOn(Date, 'now').mockReturnValue(instant)
    const start = clock.now()

    const elapsed = clock.since(start)

    expect(elapsed).toBe(expected)
  })
})

describe('Time#nowIso', () => {
  it('formats the instant returned by its own clock', () => {
    const fixedClock = new Time()
    const instant = 1_700_000_000_000
    const expected = '2023-11-14T22:13:20.000Z'

    jest.spyOn(fixedClock, 'now').mockReturnValue(instant)

    const stamp = fixedClock.nowIso()

    expect(stamp).toBe(expected)
  })

  it('produces a parseable ISO-8601 timestamp', () => {
    const isoFormat = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

    const stamp = clock.nowIso()
    const unparseable = Number.isNaN(Date.parse(stamp))

    expect(unparseable).toBe(false)
    expect(stamp).toMatch(isoFormat)
  })
})

describe('Time#now', () => {
  it('reports epoch milliseconds', () => {
    const epochMs = 1_700_000_000_000

    jest.spyOn(Date, 'now').mockReturnValue(epochMs)

    const now = clock.now()

    expect(now).toBe(epochMs)

    jest.restoreAllMocks()
  })
})
