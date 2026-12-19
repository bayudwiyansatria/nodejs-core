/**
 * Core
 */
import { ConfigurationRegistry } from '@/index'

/**
 * Exceptions
 */
import { ConfigurationError } from '@/index'

describe('resolve', () => {
  /**
   * A two-module surface standing in for the assembled real one: one module the
   * tests override, one they leave alone.
   */
  const defaults = {
    cache: {
      driver: 'memory',
      ttl: 300
    },
    logging: {
      level: 'info',
      service: 'app'
    }
  }

  beforeEach(() => {
    ConfigurationRegistry.shared.configure(defaults)
  })

  it('returns the default when nothing overrides it', () => {
    const expected = {
      driver: 'memory',
      ttl: 300
    }

    const resolved = ConfigurationRegistry.shared.resolve('cache')

    expect(resolved).toEqual(expected)
  })

  it('merges per field, so a partial override keeps the rest of the module', () => {
    const overrides = {
      cache: {
        ttl: 60
      }
    }
    const expected = {
      driver: 'memory',
      ttl: 60
    }

    ConfigurationRegistry.shared.configure(defaults, overrides)

    const resolved = ConfigurationRegistry.shared.resolve('cache')

    expect(resolved).toEqual(expected)
  })

  it('ignores an override field explicitly set to undefined', () => {
    const overrides = {
      cache: {
        ttl: undefined
      }
    }
    const expected = {
      driver: 'memory',
      ttl: 300
    }

    ConfigurationRegistry.shared.configure(defaults, overrides)

    const resolved = ConfigurationRegistry.shared.resolve('cache')

    expect(resolved).toEqual(expected)
  })

  it('leaves modules the overrides do not mention entirely alone', () => {
    const overrides = {
      cache: {
        ttl: 60
      }
    }
    const expected = {
      level: 'info',
      service: 'app'
    }

    ConfigurationRegistry.shared.configure(defaults, overrides)

    const resolved = ConfigurationRegistry.shared.resolve('logging')

    expect(resolved).toEqual(expected)
  })

  it('does not mutate the registered defaults', () => {
    const overrides = {
      cache: {
        ttl: 60
      }
    }
    const expectedTtl = 300

    ConfigurationRegistry.shared.configure(defaults, overrides)

    ConfigurationRegistry.shared.resolve('cache')

    expect(defaults.cache.ttl).toBe(expectedTtl)
  })

  it('accepts an override for a module with no default at all', () => {
    const overrides = {
      extra: {
        enabled: true
      }
    } as never
    const expected = {
      enabled: true
    }

    ConfigurationRegistry.shared.configure(defaults, overrides)

    const resolved = ConfigurationRegistry.shared.resolve('extra')

    expect(resolved).toEqual(expected)
  })

  /*
   * The diagnostic that exists so the double-loaded-package failure names
   * itself. Without it every lookup would return `undefined` and the fault
   * would surface much further downstream, wearing the name of whichever
   * binding dereferenced the settings first.
   */
  it('throws a ConfigurationError for a module registered nowhere', () => {
    const resolveAbsent = () => ConfigurationRegistry.shared.resolve('absent')

    expect(resolveAbsent).toThrow(ConfigurationError)
  })

  it('names the module and both likely causes in the error', () => {
    const moduleName = 'absent'
    let error: ConfigurationError

    try {
      ConfigurationRegistry.shared.resolve(moduleName)
    } catch (thrown) {
      error = thrown as ConfigurationError
    }

    expect(error.module).toBe(moduleName)
    expect(error.message).toContain('configure()')
    expect(error.message).toContain('two copies')
  })

  it('throws before configure has ever run', () => {
    const nothing = {}
    const resolveCache = () => ConfigurationRegistry.shared.resolve('cache')

    ConfigurationRegistry.shared.configure(nothing)

    expect(resolveCache).toThrow(ConfigurationError)
  })

  it('keeps a registry of its own apart from the shared one', () => {
    const registry = new ConfigurationRegistry()
    const { resolve } = registry
    const ownDefaults = {
      cache: {
        ttl: 5
      }
    }
    const expected = {
      ttl: 5
    }

    registry.configure(ownDefaults)

    const own = resolve('cache')
    const shared = ConfigurationRegistry.shared.resolve('cache')

    expect(own).toEqual(expected)
    expect(shared).toEqual(defaults.cache)
  })
})

describe('configure', () => {
  it('replaces the surface rather than merging into it', () => {
    const first = {
      cache: {
        driver: 'memory'
      }
    }
    const second = {
      logging: {
        level: 'debug'
      }
    }
    const expected = {
      level: 'debug'
    }
    const resolveCache = () => ConfigurationRegistry.shared.resolve('cache')

    ConfigurationRegistry.shared.configure(first)
    ConfigurationRegistry.shared.configure(second)

    const resolved = ConfigurationRegistry.shared.resolve('logging')

    expect(resolved).toEqual(expected)
    expect(resolveCache).toThrow(ConfigurationError)
  })

  it('drops overrides from a previous call along with the defaults', () => {
    const previousDefaults = {
      cache: {
        driver: 'memory',
        ttl: 300
      }
    }
    const previousOverrides = {
      cache: {
        ttl: 60
      }
    }
    const nextDefaults = {
      cache: {
        driver: 'memory',
        ttl: 300
      }
    }
    const expected = {
      driver: 'memory',
      ttl: 300
    }

    ConfigurationRegistry.shared.configure(previousDefaults, previousOverrides)
    ConfigurationRegistry.shared.configure(nextDefaults)

    const resolved = ConfigurationRegistry.shared.resolve('cache')

    expect(resolved).toEqual(expected)
  })

  it('treats omitted overrides as none', () => {
    const defaults = {
      cache: {
        driver: 'memory'
      }
    }
    const expected = {
      driver: 'memory'
    }

    ConfigurationRegistry.shared.configure(defaults)

    const resolved = ConfigurationRegistry.shared.resolve('cache')

    expect(resolved).toEqual(expected)
  })
})

describe('registered module ownership', () => {
  const inheritedNames = ['constructor', 'toString', 'hasOwnProperty', '__proto__']

  it.each(inheritedNames)('refuses the unregistered inherited name %s', module => {
    const registry = new ConfigurationRegistry()

    const resolve = () => registry.resolve(module)

    expect(resolve).toThrow(ConfigurationError)
  })

  it('ignores an inherited override for an own default module', () => {
    const defaults = {
      cache: {
        ttl: 300
      }
    }
    const inherited = {
      cache: {
        ttl: 1
      }
    }
    const overrides = Object.create(inherited)
    const registry = new ConfigurationRegistry(defaults, overrides)
    const expected = {
      ttl: 300
    }

    const resolved = registry.resolve('cache')

    expect(resolved).toEqual(expected)
  })

  it('accepts an explicitly registered module with an inherited-looking name', () => {
    const defaults = {
      constructor: {
        enabled: true
      }
    }
    const registry = new ConfigurationRegistry(defaults)
    const module = 'constructor'
    const expected = {
      enabled: true
    }

    const resolved = registry.resolve(module)

    expect(resolved).toEqual(expected)
  })
})
