/**
 * Security
 */
import { Redactor } from '@/index'

describe('redact', () => {
  const masked = '[redacted]'

  it('masks a field whose name is a credential', () => {
    const value = {
      password: 'hunter2'
    }
    const expected = {
      password: '[redacted]'
    }

    const redacted = Redactor.redact(value)

    expect(redacted).toEqual(expected)
  })

  /*
   * Matching is by substring, so one entry covers every spelling a codebase
   * accumulates. All four of these are the same secret with a different name.
   */
  const apiKeySpellings = ['apiKey', 'API_KEY', 'x-api-key', 'providerApiKey']

  it.each(apiKeySpellings)('masks %s however it is spelled', key => {
    const value = {
      [key]: 'live-key'
    }
    const expected = {
      [key]: '[redacted]'
    }

    const redacted = Redactor.redact(value)

    expect(redacted).toEqual(expected)
  })

  const credentialNames = [
    'authorization',
    'Cookie',
    'set-cookie',
    'accessToken',
    'refresh_token',
    'clientSecret',
    'jwt',
    'sessionId',
    'signature',
    'privateKey',
    'cardNumber',
    'cvv'
  ]

  it.each(credentialNames)('masks %s', key => {
    const value = {
      [key]: 'value'
    }

    const redacted = Redactor.redact(value)

    expect(redacted[key]).toBe(masked)
  })

  it('leaves fields that only describe what happened', () => {
    const line = {
      provider: 'telegram',
      status: 502,
      durationMs: 12,
      notificationId: 'n-1'
    }

    const redacted = Redactor.redact(line)

    expect(redacted).toEqual(line)
  })

  /*
   * Found in production: every field on an `authentication.failed` line was
   * masked, including the booleans saying *why* it failed. The line recorded a
   * failure and withheld its cause. A boolean cannot be a credential — there
   * are two of them, and neither is a secret.
   */
  describe('booleans', () => {
    it('keeps the booleans that explain an authentication failure', () => {
      const line = {
        verificationConfigured: true,
        tokenPresented: false,
        fixedTokenConfigured: true,
        apiKeyPresented: false
      }

      const redacted = Redactor.redact(line)

      expect(redacted).toEqual(line)
    })

    it('still masks the credential itself on the same line', () => {
      const line = {
        tokenPresented: true,
        token: 'live-token'
      }
      const expected = {
        tokenPresented: true,
        token: '[redacted]'
      }

      const redacted = Redactor.redact(line)

      expect(redacted).toEqual(expected)
    })

    /*
     * The exemption has its own exemption. A card number, a CVV, a PIN and an
     * OTP are routinely numbers, and digits in a log stream are as damaging
     * unquoted as quoted — so those names ignore the type entirely.
     */
    const typeBlindNames = ['cardNumber', 'cvv', 'cvc', 'pinCode', 'otp', 'iban']

    it.each(typeBlindNames)('masks %s whatever type it arrives as', key => {
      const asNumber = {
        [key]: 4111111111111111
      }
      const asBoolean = {
        [key]: true
      }

      const redactedNumber = Redactor.redact(asNumber)
      const redactedBoolean = Redactor.redact(asBoolean)

      expect(redactedNumber[key]).toBe(masked)
      expect(redactedBoolean[key]).toBe(masked)
    })

    it('masks a credential-named number that is not one of those', () => {
      const value = {
        apiKey: 12345
      }
      const expected = {
        apiKey: '[redacted]'
      }

      const redacted = Redactor.redact(value)

      expect(redacted).toEqual(expected)
    })
  })

  /*
   * Name-based matching, not value-based. A token-shaped string under an
   * innocent name is kept, because guessing at values would mask real data and
   * still miss anything opaque.
   */
  it('does not guess from the value', () => {
    const value = {
      traceId: 'Bearer-looking-but-not-a-secret'
    }
    const expected = {
      traceId: 'Bearer-looking-but-not-a-secret'
    }

    const redacted = Redactor.redact(value)

    expect(redacted).toEqual(expected)
  })

  it('descends into nested objects', () => {
    const value = {
      request: {
        headers: {
          authorization: 'Bearer abc'
        },
        path: '/v1'
      }
    }
    const expected = {
      request: {
        headers: {
          authorization: '[redacted]'
        },
        path: '/v1'
      }
    }

    const redacted = Redactor.redact(value)

    expect(redacted).toEqual(expected)
  })

  it('descends into arrays', () => {
    const value = {
      attempts: [
        {
          token: 'a',
          status: 500
        },
        {
          token: 'b',
          status: 200
        }
      ]
    }
    const expected = {
      attempts: [
        {
          token: '[redacted]',
          status: 500
        },
        {
          token: '[redacted]',
          status: 200
        }
      ]
    }

    const redacted = Redactor.redact(value)

    expect(redacted).toEqual(expected)
  })

  /*
   * A depth cap is what stops a payload nobody meant to log from costing
   * serialisation time in the request path — and what makes a cyclic structure
   * terminate instead of exhausting the stack.
   */
  it('stops descending past its depth limit', () => {
    const deep = {
      a: {
        b: {
          c: {
            d: {
              e: {
                f: {
                  g: 'too far'
                }
              }
            }
          }
        }
      }
    }
    const expected = {
      a: {
        b: {
          c: {
            d: {
              e: {
                f: '[redacted]'
              }
            }
          }
        }
      }
    }

    const redacted = Redactor.redact(deep)

    expect(redacted).toEqual(expected)
  })

  it('terminates on a cyclic structure', () => {
    const cyclic: Record<string, unknown> = {
      name: 'loop'
    }

    cyclic.self = cyclic

    const redactCyclic = () => Redactor.redact(cyclic)

    expect(redactCyclic).not.toThrow()
  })

  /*
   * `Logger` expands errors after this runs, and can only do so while they are
   * still `Error` instances.
   */
  it('returns an Error untouched for the logger to expand', () => {
    const error = new Error('boom')
    const value = {
      error
    }

    const redacted = Redactor.redact(value)

    expect(redacted.error).toBe(error)
  })

  const primitives: [unknown][] = [[null], [undefined], [7], ['plain'], [true]]

  it.each(primitives)('returns %p unchanged', value => {
    const redacted = Redactor.redact(value)

    expect(redacted).toBe(value)
  })

  it('does not mutate what it was given', () => {
    const original = {
      apiKey: 'live-key'
    }
    const expectedApiKey = 'live-key'

    Redactor.redact(original)

    expect(original.apiKey).toBe(expectedApiKey)
  })
})
