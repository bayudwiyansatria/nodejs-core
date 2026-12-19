/**
 * Core
 */
import { ConfigurationRegistry, Logger } from '@/index'

/**
 * Constants
 */
import { SystemDefaults } from '@/index'

/**
 * Utilities
 */
import { Time } from '@/index'

/**
 * Types
 */
import type { Overrides, SystemConfiguration } from '@/index'

describe('Logger', () => {
  /**
   * Captures one line per `console` method without letting it reach the runner.
   */
  const captured: Record<string, string[]> = {}

  beforeEach(() => {
    ConfigurationRegistry.shared.configure(SystemDefaults.value)

    for (const method of ['debug', 'info', 'warn', 'error'] as const) {
      captured[method] = []
      jest.spyOn(console, method).mockImplementation(line => {
        captured[method].push(line as string)
      })
    }
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  /**
   * Reads back the single JSON object emitted through a given console method.
   */
  const lineFrom = (method: 'debug' | 'info' | 'warn' | 'error') => JSON.parse(captured[method][0])

  it('emits one JSON object through the method matching the level', () => {
    const env = {}
    const event = 'service.started'
    const expected = {
      level: 'info',
      event: 'service.started'
    }
    const log = Logger.fromEnv(env)

    log.info(event)
    const line = lineFrom('info')

    expect(captured.info).toHaveLength(1)
    expect(line).toMatchObject(expected)
  })

  it('routes each level to its own console method', () => {
    const env = {
      LOG_LEVEL: 'debug'
    }
    const log = Logger.fromEnv(env)

    log.debug('d')
    log.info('i')
    log.warn('w')
    log.error('e')

    expect(captured.debug).toHaveLength(1)
    expect(captured.info).toHaveLength(1)
    expect(captured.warn).toHaveLength(1)
    expect(captured.error).toHaveLength(1)
  })

  it('drops lines below the configured threshold', () => {
    const env = {}
    const log = Logger.fromEnv(env)

    log.debug('too quiet')

    expect(captured.debug).toHaveLength(0)
  })

  it('lets LOG_LEVEL in the environment lower the threshold', () => {
    const env = {
      LOG_LEVEL: 'debug'
    }
    const log = Logger.fromEnv(env)

    log.debug('now audible')

    expect(captured.debug).toHaveLength(1)
  })

  it('ignores an unrecognised LOG_LEVEL in favour of the configured one', () => {
    const env = {
      LOG_LEVEL: 'chatty'
    }
    const log = Logger.fromEnv(env)

    log.debug('still quiet')
    log.info('still heard')

    expect(captured.debug).toHaveLength(0)
    expect(captured.info).toHaveLength(1)
  })

  it('accepts a nullish environment', () => {
    const logFromNull = () => Logger.fromEnv(null).info('fine')
    const logFromUndefined = () => Logger.fromEnv(undefined).info('fine')

    expect(logFromNull).not.toThrow()
    expect(logFromUndefined).not.toThrow()
  })

  /*
   * The threshold comes from the registered surface, so an override has to
   * reach the logger through `configure` alone — nothing else is wired.
   */
  it('takes its threshold from the registered configuration', () => {
    const env = {}
    const overrides: Overrides<SystemConfiguration> = {
      logging: {
        level: 'error'
      }
    }

    ConfigurationRegistry.shared.configure(SystemDefaults.value, overrides)

    const log = Logger.fromEnv(env)

    log.warn('suppressed')
    log.error('kept')

    expect(captured.warn).toHaveLength(0)
    expect(captured.error).toHaveLength(1)
  })

  /*
   * Every line says which deployment wrote it, so a line still means something
   * once it has left the console it was written to — in an export, a Logpush
   * sink, or a stream shared with another service.
   */
  it('stamps the service name from the environment on every line', () => {
    const env = {
      SERVICE_NAME: 'example-service'
    }
    const expected = 'example-service'
    const log = Logger.fromEnv(env)

    log.info('service.started')
    const line = lineFrom('info')

    expect(line.service).toBe(expected)
  })

  it('falls back to the configured service name with no environment', () => {
    const env = {}
    const overrides: Overrides<SystemConfiguration> = {
      logging: {
        service: 'article-service'
      }
    }
    const expected = 'article-service'

    ConfigurationRegistry.shared.configure(SystemDefaults.value, overrides)

    Logger.fromEnv(env).info('tagged')
    const line = lineFrom('info')

    expect(line.service).toBe(expected)
  })

  /*
   * The environment wins, and the order is the whole point: `SERVICE_NAME` sits
   * beside the deployment's own name, where a rename that misses it is visible
   * in the same diff. A constant compiled in from `config/` is in a file a
   * rename does not touch and can retain a stale template name.
   */
  it('prefers the environment over a stale configured name', () => {
    const env = {
      SERVICE_NAME: 'example-service'
    }
    const overrides: Overrides<SystemConfiguration> = {
      logging: {
        service: 'template-service'
      }
    }
    const expected = 'example-service'

    ConfigurationRegistry.shared.configure(SystemDefaults.value, overrides)

    Logger.fromEnv(env).info('tagged')
    const line = lineFrom('info')

    expect(line.service).toBe(expected)
  })

  /*
   * The failure this guards is silence. A deployment that forgets
   * `SERVICE_NAME` used to emit lines with the key simply missing: ordinary
   * looking, healthy looking, and useless the moment two services shared a
   * stream. `unknown` makes it a value a query can find.
   */
  it('says so when neither the environment nor the surface names one', () => {
    const env = {}
    const expected = 'unknown'
    const log = Logger.fromEnv(env)

    log.info('untagged')
    const line = lineFrom('info')

    expect(line.service).toBe(expected)
  })

  const blankNames = [[''], ['   ']]

  it.each(blankNames)('treats %p as unnamed rather than as a name', value => {
    const env = {
      SERVICE_NAME: value
    }
    const expected = 'unknown'
    const log = Logger.fromEnv(env)

    log.info('untagged')
    const line = lineFrom('info')

    expect(line.service).toBe(expected)
  })

  it('never leaves the service key off a line', () => {
    const log = Logger.fromEnv(null)

    log.info('untagged')
    const line = lineFrom('info')

    expect(line).toHaveProperty('service')
  })

  it('carries context onto every line', () => {
    const env = {}
    const context = {
      requestId: 'abc123'
    }
    const expected = 'abc123'
    const log = Logger.fromEnv(env, context)

    log.info('with context')
    const line = lineFrom('info')

    expect(line.requestId).toBe(expected)
  })

  it('adds context in a child while keeping the parent threshold', () => {
    const env = {}
    const context = {
      requestId: 'abc123'
    }
    const childContext = {
      component: 'ArticleService'
    }
    const expected = {
      requestId: 'abc123',
      component: 'ArticleService'
    }
    const log = Logger.fromEnv(env, context)

    log.child(childContext).info('derived')
    const line = lineFrom('info')

    expect(line).toMatchObject(expected)
  })

  it('does not let a child leak its context back into the parent', () => {
    const env = {}
    const childContext = {
      extra: 'child-only'
    }
    const log = Logger.fromEnv(env)

    log.child(childContext)
    log.info('parent')
    const line = lineFrom('info')

    expect(line.extra).toBeUndefined()
  })

  /*
   * Flat, not nested. A collector indexes what it is given, so `data.status`
   * costs every query and every dashboard column a prefix that says nothing.
   */
  it('flattens structured data onto the line', () => {
    const env = {}
    const data = {
      id: 7
    }
    const expected = {
      event: 'article.created',
      id: 7
    }
    const log = Logger.fromEnv(env)

    log.info('article.created', data)
    const line = lineFrom('info')

    expect(line).toMatchObject(expected)
    expect(line.data).toBeUndefined()
  })

  /*
   * The redaction pass is `redact`'s to prove in detail; what belongs here is
   * that the logger actually runs it, because a payload reaching the stream
   * unscrubbed is not something a later fix can take back.
   */
  it('scrubs credential-shaped fields out of the payload', () => {
    const env = {}
    const data = {
      provider: 'telegram',
      apiKey: 'live-key'
    }
    const expected = {
      provider: 'telegram',
      apiKey: '[redacted]'
    }
    const log = Logger.fromEnv(env)

    log.info('external_api.request', data)
    const line = lineFrom('info')

    expect(line).toMatchObject(expected)
  })

  /*
   * `JSON.stringify` flattens an Error to `{}`, which would silently discard
   * the only useful part of an error line.
   */
  it('expands an Error in the payload to message and stack', () => {
    const env = {}
    const data = {
      cause: new Error('boom')
    }
    const expectedMessage = 'boom'
    const log = Logger.fromEnv(env)

    log.error('failed', data)
    const { cause } = lineFrom('error')

    expect(cause.message).toBe(expectedMessage)
    expect(typeof cause.stack).toBe('string')
  })

  it('shares the supplied clock with child loggers', () => {
    const env = {}
    const context = {}
    const childContext = {
      component: 'child'
    }
    const clock = new Time()
    const instant = 1_700_000_000_000
    const expected = ['2023-11-14T22:13:20.000Z', '2023-11-14T22:13:20.000Z']

    jest.spyOn(clock, 'now').mockReturnValue(instant)
    const log = Logger.fromEnv(env, context, clock)
    const child = log.child(childContext)

    log.info('parent')
    child.info('child')
    const timestamps = captured.info.map(line => JSON.parse(line).time)

    expect(timestamps).toEqual(expected)
  })

  it('stamps an ISO timestamp on every line', () => {
    const env = {}
    const log = Logger.fromEnv(env)

    log.info('timed')
    const line = lineFrom('info')
    const unparseable = Number.isNaN(Date.parse(line.time))

    expect(unparseable).toBe(false)
  })

  /*
   * `event` names what happened for a query; `message` says it in English for
   * whoever is reading. Most log viewers show only the latter, so it is never
   * allowed to be empty — the event name stands in when nobody wrote one.
   */
  describe('message', () => {
    it('falls back to the event name when none is given', () => {
      const env = {}
      const event = 'notification.sent'
      const expected = {
        event: 'notification.sent',
        message: 'notification.sent'
      }
      const log = Logger.fromEnv(env)

      log.info(event)
      const line = lineFrom('info')

      expect(line).toMatchObject(expected)
    })

    it('keeps the event name intact when a sentence is given', () => {
      const env = {}
      const event = 'notification.sent'
      const data = {
        provider: 'telegram'
      }
      const sentence = 'Notification sent via telegram'
      const expected = {
        event: 'notification.sent',
        message: 'Notification sent via telegram',
        provider: 'telegram'
      }
      const log = Logger.fromEnv(env)

      log.info(event, data, sentence)
      const line = lineFrom('info')

      expect(line).toMatchObject(expected)
    })

    it('emits a sentence with no payload', () => {
      const env = {}
      const event = 'request.completed'
      const sentence = 'Request completed: GET / (404)'
      const log = Logger.fromEnv(env)

      log.warn(event, undefined, sentence)
      const line = lineFrom('warn')

      expect(line.message).toBe(sentence)
    })
  })

  /*
   * Both context and payload are merged onto the line, and either can arrive
   * carrying a key the line already owns — a forwarded upstream record most
   * of all, where `level` and `message` are exactly what its own fields are
   * called. A payload that wins would file an error line as info, and a
   * severity filter would never show it again.
   */
  describe('reserved keys', () => {
    const reservedKeys = ['level', 'event', 'message']

    it.each(reservedKeys)('does not let a payload overwrite %s', key => {
      const env = {}
      const hijacked = 'hijacked'
      const data = {
        [key]: hijacked
      }
      const log = Logger.fromEnv(env)

      log.error('request.failed', data)
      const line = lineFrom('error')

      expect(line[key]).not.toBe(hijacked)
    })

    it('does not let context overwrite the level', () => {
      const env = {}
      const context = {
        level: 'debug'
      }
      const expected = 'error'
      const log = Logger.fromEnv(env, context)

      log.error('request.failed')
      const line = lineFrom('error')

      expect(line.level).toBe(expected)
    })
  })

  /*
   * The kernel narrows nothing on its own. Deciding a field is redundant means
   * knowing what the runtime already records, which is an adapter's knowledge —
   * so the default here admits everything and `LOG_FIELDS` does the narrowing.
   */
  describe('field selection', () => {
    it('emits every context field by default', () => {
      const env = {
        SERVICE_NAME: 'example-service'
      }
      const context = {
        requestId: 'r1',
        colo: 'SIN'
      }
      const expected = {
        service: 'example-service',
        requestId: 'r1',
        colo: 'SIN'
      }
      const log = Logger.fromEnv(env, context)

      log.info('tagged')
      const line = lineFrom('info')

      expect(line).toMatchObject(expected)
    })

    it('keeps only the declared context fields', () => {
      const env = {
        SERVICE_NAME: 'example-service',
        LOG_FIELDS: 'requestId,method'
      }
      const context = {
        requestId: 'r1',
        method: 'POST',
        colo: 'SIN'
      }
      const expected = {
        requestId: 'r1',
        method: 'POST'
      }
      const log = Logger.fromEnv(env, context)

      log.info('narrowed')
      const line = lineFrom('info')

      expect(line).toMatchObject(expected)
      expect(line.colo).toBeUndefined()
      expect(line.service).toBeUndefined()
    })

    it('never filters the payload', () => {
      const env = {
        LOG_FIELDS: 'requestId'
      }
      const context = {
        colo: 'SIN'
      }
      const data = {
        reason: 'api_key_absent'
      }
      const expected = 'api_key_absent'
      const log = Logger.fromEnv(env, context)

      log.warn('authentication.failed', data)
      const line = lineFrom('warn')

      expect(line.reason).toBe(expected)
    })

    /*
     * An empty declaration is a deployment saying the level, the event and the
     * message are the whole line — not the same as leaving it unset, which is
     * why it cannot fall through to the surface.
     */
    it('treats an empty declaration as no context at all', () => {
      const env = {
        SERVICE_NAME: 'example-service',
        LOG_FIELDS: ''
      }
      const context = {
        requestId: 'r1'
      }
      const expected = {
        level: 'info',
        event: 'bare',
        message: 'bare'
      }
      const log = Logger.fromEnv(env, context)

      log.info('bare')
      const line = lineFrom('info')

      expect(line).toMatchObject(expected)
      expect(line.requestId).toBeUndefined()
      expect(line.service).toBeUndefined()
    })

    it('reads a star as every field', () => {
      const env = {
        LOG_FIELDS: '*'
      }
      const context = {
        requestId: 'r1',
        colo: 'SIN'
      }
      const expected = {
        requestId: 'r1',
        colo: 'SIN'
      }
      const log = Logger.fromEnv(env, context)

      log.info('everything')
      const line = lineFrom('info')

      expect(line).toMatchObject(expected)
    })

    it('tolerates spacing in the declaration', () => {
      const env = {
        LOG_FIELDS: ' requestId , method '
      }
      const context = {
        requestId: 'r1',
        method: 'GET'
      }
      const expected = {
        requestId: 'r1',
        method: 'GET'
      }
      const log = Logger.fromEnv(env, context)

      log.info('spaced')
      const line = lineFrom('info')

      expect(line).toMatchObject(expected)
    })

    it('takes the declaration from the configured surface', () => {
      const env = {}
      const overrides: Overrides<SystemConfiguration> = {
        logging: {
          fields: ['requestId']
        }
      }
      const context = {
        requestId: 'r1',
        colo: 'SIN'
      }
      const expectedRequestId = 'r1'

      ConfigurationRegistry.shared.configure(SystemDefaults.value, overrides)

      Logger.fromEnv(env, context).info('from surface')
      const line = lineFrom('info')

      expect(line.requestId).toBe(expectedRequestId)
      expect(line.colo).toBeUndefined()
    })

    it('prefers the environment over the configured surface', () => {
      const env = {
        LOG_FIELDS: 'colo'
      }
      const overrides: Overrides<SystemConfiguration> = {
        logging: {
          fields: ['requestId']
        }
      }
      const context = {
        requestId: 'r1',
        colo: 'SIN'
      }
      const expectedColo = 'SIN'

      ConfigurationRegistry.shared.configure(SystemDefaults.value, overrides)

      Logger.fromEnv(env, context).info('env wins')
      const line = lineFrom('info')

      expect(line.colo).toBe(expectedColo)
      expect(line.requestId).toBeUndefined()
    })

    it('drops the timestamp when it is not declared', () => {
      const env = {
        LOG_FIELDS: 'requestId'
      }
      const context = {
        requestId: 'r1'
      }
      const log = Logger.fromEnv(env, context)

      log.info('untimed')
      const line = lineFrom('info')

      expect(line.time).toBeUndefined()
    })

    it('carries the declaration into a child', () => {
      const env = {
        LOG_FIELDS: 'requestId'
      }
      const context = {
        requestId: 'r1'
      }
      const childContext = {
        colo: 'SIN'
      }
      const expectedRequestId = 'r1'
      const log = Logger.fromEnv(env, context)

      log.child(childContext).info('derived')
      const line = lineFrom('info')

      expect(line.requestId).toBe(expectedRequestId)
      expect(line.colo).toBeUndefined()
    })
  })
})
