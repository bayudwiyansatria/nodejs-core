# Configuration

Call `ConfigurationRegistry.configure()` during application startup, then read settings through
`ConfigurationRegistry.resolve()`.

## Registering settings

```
ConfigurationRegistry.configure(defaults, overrides)   ← the application calls this, once, at startup
        │
        ▼
  the registry                    ← module state inside this package
        │
        ▼
ConfigurationRegistry.resolve<S>('cache')               ← everything downstream reads this
```

The application combines this package's runtime-neutral `SystemDefaults.value` with an adapter's platform defaults and
any application overrides:

```ts
import { ConfigurationRegistry, SystemDefaults } from '@bayudwiyansatria/core'
import { platformDefaults } from '<the-adapter-package>'

ConfigurationRegistry.configure({ ...SystemDefaults.value, ...platformDefaults }, overrides)
```

This package owns `delivery`, `logging`, and `security`. Adapters supply separate modules for platform resources. Keep
those module names distinct when combining defaults with object spread.

## Reading a setting

```ts
const { level, service } = ConfigurationRegistry.resolve<LoggingSettings>('logging')
```

The type argument declares the expected shape; it does not validate the registered settings. The application must
register a compatible value. Callers receive the resolved settings without needing to distinguish defaults from
overrides.

## Merge semantics

Overrides replace individual top-level fields within a module:

```ts
ConfigurationRegistry.configure({ cache: { driver: 'memory', ttl: 300 } }, { cache: { ttl: 60 } })

ConfigurationRegistry.resolve('cache') // { driver: 'memory', ttl: 60 }
```

Overriding `ttl` keeps the default `driver`. Fields set to `undefined` are ignored. Nested objects are replaced as field
values; they are not recursively merged.

Modules the overrides do not mention are untouched, and `ConfigurationRegistry.configure()` never mutates the objects it
is given.

Calling `ConfigurationRegistry.configure()` again replaces all registered defaults and overrides. Tests can use this to
install a fresh fixture.

## The ordering rule

**`ConfigurationRegistry.configure()` must run before anything resolves a setting.**

Static imports evaluate their dependencies before statements in the importing module run:

```ts
import { ConfigurationRegistry } from '@bayudwiyansatria/core'
import { CacheService } from '<the-adapter-package>'

ConfigurationRegistry.configure(...) // dependencies have already evaluated
```

**For adapter authors:** defer resolution until first use. A module-level accessor or its constructor must not resolve
settings before the application has configured them. A memoised getter can resolve settings when they are first needed.

**For application authors:** put `ConfigurationRegistry.configure()` in a configuration module. Modules that read
settings during initialization must import it before reading those settings:

```ts
// src/config/index.ts
ConfigurationRegistry.configure(defaults, overrides)
```

```ts
// src/app.ts
import './config' // must come first
```

Keep initialization dependencies explicit and avoid cycles. Route and middleware registration can read settings during
startup, so configuration must already be registered at that point.

## When it goes wrong

`ConfigurationRegistry.resolve()` throws `ConfigurationError` when a module is registered in neither the defaults nor
the overrides. Check the requested module name and these common causes:

- **`ConfigurationRegistry.configure()` has not run** — check initialization order.
- **Two copies of this package are loaded** — the registry is module state, so a second copy means
  `ConfigurationRegistry.configure()` seeds one registry while `ConfigurationRegistry.resolve()` reads the other, and
  every lookup misses. This is what happens when a bundler inlines the kernel into an adapter package instead of leaving
  it external.

Adapters must keep this package external in their bundles so they share the application's registry.

## Adding a setting

1. Add the field to the relevant `*Settings` interface.
2. Give it a default in `SystemDefaults.value`, or in the adapter's defaults if a platform resource settles it.
3. Read it through `ConfigurationRegistry.resolve()`.

An application overrides it without either package changing.
