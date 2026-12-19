# CHANGELOG

All notable changes to this project will be documented in this file.

See detailed changes in [docs/changes-log/](docs/changes-log/) for each work session, and
[docs/release-notes/](docs/release-notes/) for each release.

The format follows [Keep a Changelog](https://keepachangelog.com/), and releases follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- Configuration resolution requires an own registered module rather than accepting inherited property names.
- Retry counts outside the safe integer range use one attempt. Invalid backoff uses zero, overflowing waits stop
  retries, and zero waits retain the requested finite budget.

### Development

- Preserve vendor restrictions in leaf-layer linting and reject relative core imports. Documentation rules cover CRLF,
  default exports and filename mismatches, with CLI regression tests for both line endings.
- Group retry options under their parent, use Time constructor properties, and align spec imports, expectations and
  tooling spacing without changing the public API.

### Documentation

- Correct the supported package series, SQL capability description, utility behavior and test compiler policy. The
  documentation image uses Node 24, and the deployment documentation describes TypeDoc-only GitHub Pages publication.

### Security

- Override the documentation toolchain's `css-what` dependency to `^8.1.0`, fixing CSS selector escaping and nested
  selector stack overflows. The dependency audit reports zero vulnerabilities.

## [1.5.2] - 2026-12-14

See the [release notes](docs/release-notes/1.5.2.md) and the [release review](docs/changes-log/2026-12-14.md).

Instance forms where a class keeps state or depends on something a test controls, with the replaced statics kept as
deprecated aliases, and objects and arguments written one per line. Existing static calls remain available and no export
was removed. See the [2026-12-13 changes log](docs/changes-log/2026-12-13.md).

### Added

- **Instance forms**: `ConfigurationRegistry.shared` and `new ConfigurationRegistry(defaults, overrides)`, whose
  `configure` and `resolve` are arrow-function fields; `new Retry(registry, sleep).run(...)`; `new Time().now()`,
  `nowIso()` and `since()`; `new Signature().sign(...)` and `verify(...)`; and `new ApiTokenVerifier(clock).verify(...)`
  and `verifyWithKeys(...)`. `Signature` and `ApiTokenVerifier` instances share the isolate's key cache

### Deprecated

- The static `ConfigurationRegistry.configure`, `resolve`, `defaults` and `overrides`, `Retry.run`, `Time.now`, `nowIso`
  and `since`, `Signature.sign` and `verify`, and `ApiTokenVerifier.verify` and `verifyWithKeys`, in favour of the
  instance forms above. Each delegates to an instance and is removed in 2.0.0. `ConfigurationRegistry.defaults` and
  `overrides` are now accessors over the shared registry, still readable and writable

### Changed

- Statics whose answer depends only on their arguments stay static, with no alias: `Json`, `List`, `Text`,
  `SafeComparison`, `Redactor`, `Retry.isRetryable`, `ApiTokenVerifier.routeFor` and the private parsers of `Logger` and
  `LogFields`. `Logger`, `LogFields` and `Retry` read `ConfigurationRegistry.shared`, and `Logger` stamps its lines
  through a `Time`
- Object literals with properties are written one property per line, and a call whose argument other than the last spans
  lines gives every argument its own line, across `src/` and `test/`. The change is layout only, checked token by token

### Fixed

- `Time.nowIso()` reads the instance clock through `now()`, and `Logger.fromEnv(env, context, clock)` accepts an
  optional clock that child loggers retain, so tests can control timestamps without replacing the global clock

### Development

- Prettier `^3.10.2`, with `objectWrap: preserve` so a format run keeps expanded objects expanded
- Specs read as arrange, act, assert: named inputs and expectations, one named call under test, and no call inside
  `expect`, with the same tests, rows and assertions as before

### Documentation

- Standardized service-name examples across source comments, tests, and documentation.

### Security

- Ignored local environment files to reduce accidental credential commits.

## [1.5.1] - 2026-12-08

API tokens verified against the authentication center's published keys, so a service holds no signing secret. See the
[release notes](docs/release-notes/1.5.1.md) and the [2026-12-08 changes log](docs/changes-log/2026-12-08.md).

### Added

- **`ApiTokenVerifier.verifyWithKeys(token, keys, options)`**, which checks an `ES256` token against the public keys the
  authentication center publishes, so a deployment verifies tokens without holding any secret and cannot mint one. The
  header must name `ES256` and a `kid`; an `HS256` or unsigned token, an unknown `kid` and a key for another algorithm
  or curve are refused
- **`ApiTokenSettings.keySetUrl`**, where the keys are published, and **`PublicSigningKey`** and **`SigningKeySource`**,
  the key and the interface an adapter implements to fetch and cache the set; the kernel fetches nothing

### Changed

- `verify` and `verifyWithKeys` share one private claim check, so the two cannot drift apart

## [1.5.0] - 2026-12-08

Platform API token verification, the contract between the authentication center and the services that accept its tokens.
See the [release notes](docs/release-notes/1.5.0.md) and the [2026-12-08 changes log](docs/changes-log/2026-12-08.md).

### Added

- **`ApiTokenVerifier`**, which checks a platform API token: an HS256 JWT with the issuer, audience, lifetime and a
  subject the settings require. `verify(token, secret, options)` answers the token's subject and scopes, or `null` for
  any token it refuses, without saying why. `routeFor(routes, method, path)` answers the route that accepts a token for
  a request, if any; a route opens `GET` and `HEAD` unless it names its methods
- **`ApiTokenSettings`, `ApiTokenRoute` and `ApiTokenClaims`**, the contract between the authentication center that
  signs tokens and the services that accept them. An adapter's security middleware takes the settings

### Changed

- The Release workflow's GitHub Pages job grants `pages: write` and `id-token: write`, which the shared Pages workflow
  cannot grant itself

### Fixed

- The README's public API table lists the Errors and Utilities rows again; a 1.4.0 edit had folded them into the
  deprecation note

## [1.4.0] - 2026-12-07

Class forms of the configuration and security helpers, with the old names kept as deprecated aliases, and a clean
development dependency audit. No public behaviour changed. See the [release notes](docs/release-notes/1.4.0.md) and the
[2026-12-06 changes log](docs/changes-log/2026-12-06.md).

### Added

- **Class forms** of the module values: `ConfigurationRegistry.configure` and `ConfigurationRegistry.resolve`,
  `SystemDefaults.value`, `Redactor.redact` and `SafeComparison.equals`. `ConfigurationRegistry` is now exported

### Deprecated

- `configure`, `resolve`, `systemDefaults`, `redact` and `timingSafeEqual`, in favour of the class forms above. They
  behave exactly as their replacements and are removed in 2.0.0

### Changed

- The source follows the project's code style: classes one per file, import banners, and `@author`, `@version` and
  `@since` on every declaration and member. Module constants in `Logger`, `Retry`, `LogFields`, `Signature` and the
  redaction rules moved onto their classes. No public behaviour changed
- Feature, Main and Release workflows run Node 24
- `honkit` `^8.1.0` and dependency overrides for `glob`, `minimatch`, `typedoc`, `js-beautify` and `websocket-driver`;
  `npm audit` reports no vulnerabilities

### Security

- The development lockfile goes from 34 vulnerable packages (2 critical) to none, including `websocket-driver` and `qs`
  under HonKit 6's live-reload server, and `cross-spawn` under ESLint and Jest. No runtime dependency was affected

## [1.3.2] - 2026-10-26

Development dependency security fixes, readability, and development checks, with no runtime or public API changes. See
the [release notes](docs/release-notes/1.3.2.md) and the [2026-10-26 changes log](docs/changes-log/2026-10-26.md).

### Development

- Added formatting checks to `npm test` and extended linting to tests.
- Enforced blank lines around logical statement groups and between class members.
- Shortened repetitive API and test commentary while preserving behavior and public contracts.

### Documentation

- Added a local readability guide with code, test, and writing examples.
- Removed the developer-book link to the deleted October 4 engineering record.

### Security

- Updated the development lockfile's `handlebars` from 4.7.9 to 4.7.10 to address critical
  [CVE-2026-106445](https://github.com/handlebars-lang/handlebars.js/security/advisories/GHSA-p8wg-vrv2-v86f) and
  [CVE-2026-106446](https://github.com/handlebars-lang/handlebars.js/security/advisories/GHSA-8r5x-fm3f-whwj).
- Refreshed `undici`, `brace-expansion`, `markdown-it`, and `serialize-javascript` to patched versions. The
  [release notes](docs/release-notes/1.3.2.md) list the CVEs and resolved versions.
- Added `js-yaml` overrides at `^4.3.2` for `front-matter` and `@istanbuljs/load-nyc-config`.
- The October 26 lockfile audit reported zero vulnerabilities. No runtime dependencies were added.

## [1.3.1] - 2026-09-17

`Retry` moves in beside the `delivery` settings it reads. See the [release notes](docs/release-notes/1.3.1.md) and the
[2026-09-17 changes log](docs/changes-log/2026-09-17.md).

### Added

- **`Retry`** — a bounded retry with exponential backoff. `Retry.run(operation, options)` reads its attempt count and
  backoff from `delivery.retries` and `delivery.retryBackoffMs`, which `systemDefaults` has registered since 1.1.0 with
  nothing in the package reading them. Resolved inside each call, never at module scope
- **`Retry.isRetryable(error)`**, the default judgement. Retries `429`, the `5xx` gateway family and network failures;
  never an abort or a timeout. It recognises an HTTP failure by shape, an `Error` carrying a numeric `status`, so the
  kernel still takes no dependency on the client that threw it
- **`RetryOptions`** — `attempts`, `backoffMs`, `isRetryable`, `logger`, and `event`, the name each re-attempt's `warn`
  line carries (`'retry'` unless given)

### Documentation

- Corrected stale support, release-note, and changes-log links before public repository publication
- Documented GitHub Packages authentication and the Node.js 22 development baseline
- Expanded the contributing and security policies and improved issue and pull request templates
- Updated the configuration reference and replaced the obsolete template-oriented agent guide

## [1.3.0] - 2026-09-11

Two helpers, each promoted from consumers that had written it separately — one of which had already disagreed at the
boundary. See the changes logs for [2026-09-05](docs/changes-log/2026-09-05.md) and
[2026-09-11](docs/changes-log/2026-09-11.md).

### Added

- **`List`** — array helpers for the case where a batch has a ceiling the caller knows and the callee does not.
  `List.chunk(values, size)` splits a list into consecutive runs of at most `size`
- **`Json`** — JSON helpers for untrusted input. `Json.parse<T>(text)` answers a value or `null` instead of throwing, so
  a route reading a body decides its status code in one line rather than wrapping every read in a `try`/`catch`. `null`
  covers malformed syntax, an empty body, and a bare `null` literal alike; a falsy primitive that is still a value (`0`,
  `false`) comes back intact. It was identical in two consumers, differing only in its example
- **A defined behaviour for an unusable `size`.** Two private copies of this function were in production and disagreed
  exactly here: one clamped the step to `1`, the other returned the whole input as a single run. `List.chunk` clamps.
  Returning one unbounded run breaks the only promise the function makes, and breaks it toward the failure — the caller
  asked for a bounded batch because something downstream has a limit. Anything that is not a finite number of one or
  more is treated as one, `NaN` included, since a size read from a missing environment variable arrives that way

### Changed

- **The note on `utils/` no longer claims the kernel needs everything in it.** It did not: nothing in `src/` calls
  `Signature` either. Published helpers are the pure, vendor-neutral ones, whether or not the kernel itself calls them

## [1.2.1] - 2026-08-24

What 330 production log records showed about the lines 1.2.0 produces: half of every line was a field paid for twice,
and the one column a person reads was blank. See the [release notes](docs/release-notes/1.2.1.md).

### Breaking Changes

- **The payload is flattened onto the line.** `logger.info('article.created', { id: 7 })` emits `{ …, "id": 7 }` rather
  than `{ …, "data": { "id": 7 } }`. A collector indexes `id`, not `data.id`, so a dashboard column is named for what it
  holds instead of for a nesting level. No call site changes; anything reading `data.x` reads `x`
- **Every line carries a `message`** alongside its `event`, defaulting to the event name when no sentence is given. They
  are different things and both belong: `event` is what a query filters on, `message` is the column most log viewers
  show by default
- **Context fields pass an allow-list.** The kernel default admits everything, so nothing disappears on its own — but a
  `logging.fields` on the configuration surface or a `LOG_FIELDS` in the environment drops what it does not name,
  `service` and `time` included

### Added

- **`LogFields`** — resolves which context fields reach the line, from `LOG_FIELDS` in the environment first,
  `logging.fields` on the surface second, and `*` last. `*` admits every field; an empty declaration admits none, which
  is not the same as leaving it unset. The kernel narrows nothing by itself, because knowing which fields a runtime
  already records is an adapter's knowledge
- **`LoggingSettings.fields`** — the surface-level form of the same declaration, and where an adapter states it
- **An optional third argument on `debug`, `info`, `warn` and `error`** — a sentence for whoever reads the stream.
  Existing call sites are unaffected and fall back to the event name

### Fixed

- **`redact` no longer masks booleans.** Every field on a production `authentication.failed` line came back
  `[redacted]`, including the four booleans that said why it failed — a line that recorded a failure and withheld its
  cause. A boolean cannot carry a credential, so booleans pass; `cardNumber`, `cvv`, `cvc`, `pinCode`, `otp` and `iban`
  are exempt from that and mask whatever type they arrive as

## [1.2.0] - 2026-08-23

Three changes to `Logger`, all consequences of one observation: the runtimes this kernel is deployed on already know
things it was restating. See the [release notes](docs/release-notes/1.2.0.md).

### Breaking Changes

- **Lines carry `event` where they carried `message`**, and the value is a dotted event name rather than a sentence. The
  method signatures are unchanged, so nothing stops compiling; what changes is the field a query filters on. A collector
  that indexes JSON fields turns `event` into a column, which makes `event = notification.failed` a filter and the count
  of one event a series — neither of which a prose message can be
- **The service name comes from `SERVICE_NAME` in the environment**, ahead of `logging.service` on the configuration
  surface. A name in the environment sits beside the deployment's own name, where a rename that misses it shows up in
  the same diff; a constant compiled in from `config/` sits in a file a rename does not touch, which is how a Worker
  spent production logging a stale template name. `LoggingSettings.service` is now optional and `systemDefaults`
  supplies none, so code reading it reads `string | undefined`
- **A line with no name available reads `service: "unknown"`** rather than omitting the field, so a forgotten
  `SERVICE_NAME` is a query result rather than an invisible gap

### Added

- **`redact`** — scrubs credential-named fields out of a structure bound for a log stream, matching on field names
  separator- and case-insensitively, walking arrays and nested objects to a bounded depth, and returning `Error` values
  untouched. In `security/` rather than `utils/` on the same intent test as `timingSafeEqual`: it exists because the
  obvious alternative is unsafe
- **`LogContext.component`** — which part of an application wrote a line, where `service` says which service. Call sites
  previously overwrote `service` with a class name, so the field meant two different things depending on the line

### Changed

- **`Logger` runs every payload through `redact`** before serialising. Redaction first, then `Error` expansion — the
  order matters, because redaction leaves errors alone precisely so the second pass can recognise them

## [1.1.0] - 2026-08-08

One addition. An application can now say how hard it tries when it posts to a service it does not control, through the
same `configure`/`resolve` path every other setting travels.

### Breaking Changes

- **`SystemConfiguration` gains a required member**, `delivery`. Anything constructing that surface by hand rather than
  spreading `systemDefaults` will stop type-checking until it supplies one. The spread form — what the boilerplate and
  every service forked from it does — is unaffected, which is why this lands as a minor

### Added

- **`DeliverySettings`** — `timeoutMs`, `retries`, `retryBackoffMs`, and `userAgent`, describing how an outbound request
  behaves. It belongs in the kernel by the same test everything else here passes: it names no vendor, no runtime, and no
  HTTP framework
- **`SystemConfiguration.delivery`** and **`systemDefaults.delivery`** — ten seconds an attempt, two retries, a backoff
  doubling from 250 ms, and a deliberately generic `'app'` as the user agent, matching the placeholder discipline
  `logging.service` follows

The entry point now publishes 43 names, up from 42. The `exports` map is unchanged.

### Notes

- **Nothing in this package reads it.** This package publishes the shape and the default; the application that actually
  posts is where the policy gets applied. Adding a delivery client here would mean shipping an HTTP client from a
  package whose whole premise is that it ships none
- Runtime behaviour is unchanged. No existing field moved, no default was re-tuned, and nothing new is read at startup
- 85 specs across nine suites, unchanged from 1.0.0 — the honest outcome for a release that adds a type and an object
  literal

See [docs/release-notes/1.1.0.md](docs/release-notes/1.1.0.md) for full release details.

## [1.0.0] - 2026-08-07

First release of `@bayudwiyansatria/core`, the vendor-neutral kernel. The code previously lived inside an application as
`src/core/system/`; this repository previously held the Node.js library template, whose scaffolding was replaced and
whose placeholder source was removed.

### Added

- **Capabilities** — `Capability` and the ten interfaces over it (`CacheStore`, `CoordinationStore`, `DataStore`,
  `InferenceEngine`, `MessageQueue`, `ObjectStore`, `RateLimiter`, `SqlConnectionProvider`, `TelemetrySink`,
  `VectorIndex`), plus `RequestMetadata` and the shapes their calls exchange
- **Configuration** — `configure`, `resolve`, `systemDefaults`, and the settings shapes. `configure()` is new: it
  replaces `resolve()`'s import of the application's own `src/config/`, which a package cannot reach across its boundary
- **Contracts** — `Service` and the `APIResponse` envelope its `ok()` / `fail()` builders produce
- **No-op implementations** — `NoopCacheStore`, `NoopMessageQueue`, `NoopRateLimiter`, `NoopTelemetrySink`, each
  degrading exactly as its interface documents
- **Observability** — `Logger`, `LogContext`, and the `LOG_LEVEL` environment override
- **Security and utilities** — `timingSafeEqual`, `Signature`, `Text`, `Time`
- **Errors** — `MissingCapabilityError` and `ConfigurationError`
- **Kernel-purity ESLint rule** — no `@cloudflare/*`, `hono`, or `cloudflare:*` anywhere in `src/`, plus a leaf-layer
  rule keeping `types/`, `constants/`, `exceptions/`, `security/`, and `utils/` free of `core/`

### Changed

- `Logger.fromEnv` takes `{ LOG_LEVEL?: string } | null | undefined` rather than a platform-specific `Env` — the only
  real reference to a runtime type in the package
- `resolve()` is generic over the settings shape (`resolve<CacheSettings>('cache')`), since the kernel cannot know the
  assembled surface
- `systemDefaults.logging.service` is `'app'` rather than the name of the application this came from
- `Signature` derives its key type from `crypto.subtle` rather than the ambient `CryptoKey`, which is only global when a
  runtime-specific lib is in scope

### Notes

- The `exports` map exposes `.` and `./package.json` only. There are no deep import paths, so the `src/` layout is not
  part of the public contract
- 85 specs across nine suites; statement coverage 99.45%

See [docs/release-notes/1.0.0.md](docs/release-notes/1.0.0.md) for full release details.

[Unreleased]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.5.2...HEAD
[1.5.2]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.5.1...1.5.2
[1.5.1]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.5.0...1.5.1
[1.5.0]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.4.0...1.5.0
[1.4.0]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.3.2...1.4.0
[1.3.2]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.3.1...1.3.2
[1.3.1]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.3.0...1.3.1
[1.3.0]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.2.1...1.3.0
[1.2.1]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.2.0...1.2.1
[1.2.0]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.1.0...1.2.0
[1.1.0]: https://github.com/bayudwiyansatria/nodejs-core/compare/1.0.0...1.1.0
[1.0.0]: https://github.com/bayudwiyansatria/nodejs-core/releases/tag/1.0.0
