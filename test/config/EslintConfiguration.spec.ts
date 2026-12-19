/**
 * Libraries
 */
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

type LintOutput = {
  messages: {
    ruleId: string | null
    fatal?: boolean
  }[]
}

const lint = (source: string, filename: string) => {
  const executable = join(process.cwd(), 'node_modules/eslint/bin/eslint.js')
  const options = {
    project: null
  }
  const parserOptions = JSON.stringify(options)
  const args = [
    executable,
    '--stdin',
    '--stdin-filename',
    filename,
    '--parser-options',
    parserOptions,
    '--format',
    'json'
  ]
  const execution = spawnSync(process.execPath, args, {
    input: source,
    encoding: 'utf8'
  })

  if (execution.error) {
    throw execution.error
  }

  const output = JSON.parse(execution.stdout) as LintOutput[]

  return {
    status: execution.status,
    messages: output.flatMap(item => item.messages)
  }
}

describe('documentation and layer enforcement', () => {
  const lineEndings = [
    {
      name: 'LF',
      separator: '\n'
    },
    {
      name: 'CRLF',
      separator: '\r\n'
    }
  ]
  const violations = [
    {
      name: 'kind arguments',
      filename: 'src/utils/Example.ts',
      source: '/**\n * @class Example\n */\nexport class Example {}\n',
      rule: 'documentation/kind-tag-without-argument'
    },
    {
      name: 'redundant tags',
      filename: 'src/utils/Example.ts',
      source: '/**\n * @public\n */\nexport class Example {}\n',
      rule: 'documentation/no-redundant-tag'
    },
    {
      name: 'two named declarations',
      filename: 'src/utils/Example.ts',
      source: 'export class Example {}\nexport class Other {}\n',
      rule: 'documentation/one-declaration-per-file'
    },
    {
      name: 'a named and a default declaration',
      filename: 'src/utils/Example.ts',
      source: 'export class Example {}\nexport default class Other {}\n',
      rule: 'documentation/one-declaration-per-file'
    },
    {
      name: 'a mismatched filename',
      filename: 'src/utils/Example.ts',
      source: 'export class Other {}\n',
      rule: 'documentation/one-declaration-per-file'
    },
    {
      name: 'a vendor import in core',
      filename: 'src/core/Example.ts',
      source: "import { Hono } from 'hono'\nexport const Example = Hono\n",
      rule: 'no-restricted-imports'
    },
    {
      name: 'a vendor import in a leaf',
      filename: 'src/utils/Example.ts',
      source: "import { Hono } from 'hono'\nexport const Example = Hono\n",
      rule: 'no-restricted-imports'
    },
    {
      name: 'a core import through the alias',
      filename: 'src/utils/Example.ts',
      source: "import { Logger } from '@/core/Logger'\nexport const Example = Logger\n",
      rule: 'no-restricted-imports'
    },
    {
      name: 'a core import through a relative path',
      filename: 'src/utils/Example.ts',
      source: "import { Logger } from '../core/Logger'\nexport const Example = Logger\n",
      rule: 'no-restricted-imports'
    }
  ]

  describe.each(lineEndings)('$name', ({ separator }) => {
    it.each(violations)('rejects $name', ({ source, filename, rule }) => {
      const code = source.replace(/\n/g, separator)

      const result = lint(code, filename)
      const rejected = result.messages.some(message => message.ruleId === rule)

      expect(result.status).toBe(1)
      expect(rejected).toBe(true)
    })

    it('accepts a documented pure helper imported through the source alias', () => {
      const source = "/**\n * @class\n */\nimport { Time } from '@/utils/Time'\nexport const Example = Time\n"
      const filename = 'src/utils/Example.ts'
      const code = source.replace(/\n/g, separator)

      const result = lint(code, filename)

      expect(result.status).toBe(0)
      expect(result.messages).toHaveLength(0)
    })
  })
})
