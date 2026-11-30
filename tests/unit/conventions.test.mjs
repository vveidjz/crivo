import { equal, ok } from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import { it } from "node:test"
import { fileURLToPath } from "node:url"

it("should enforce project conventions and accept the corresponding valid modules", (context) => {
  const root = mkdtempSync(join(tmpdir(), "crivo-lint-"))
  context.after(() => rmSync(root, { recursive: true, force: true }))
  cpSync(".gitignore", join(root, ".gitignore"))
  cpSync("biome.json", join(root, "biome.json"))
  cpSync("scripts/biome", join(root, "scripts/biome"), { recursive: true })

  const cases = [
    [
      "src/price.ts",
      "export function price() { return 1 }",
      ["useExplicitReturnType"],
    ],
    [
      "src/order.ts",
      "export function price(): number { return 1 }\n\nexport const symbol = 'R$'",
      ["Place module constants"],
    ],
    [
      "src/spacing.ts",
      "export const value = 1\nexport function price(): number { return value }",
      ["Leave a blank line"],
    ],
    [
      "src/local.ts",
      "import value from './other.ts'\n\nexport { value }",
      ["noRestrictedImports"],
    ],
    ["src/default.ts", "export default 1", ["noDefaultExport"]],
    [
      "src/star.ts",
      "import * as lib from 'library'\n\nexport { lib }",
      ["noNamespaceImport"],
    ],
    [
      "src/star-type.ts",
      "import type * as lib from 'library'\n\nexport type { lib }",
      ["Import the types"],
    ],
    [
      "src/model.ts",
      "export interface Product { name: string }",
      ["Move this declaration"],
    ],
    [
      "tests/example.test.mjs",
      "import { test } from 'node:test'\n\ntest('should work', () => {})",
      ["useConsistentTestIt"],
    ],
    [
      "tests/title.spec.ts",
      "import { test as it } from '@playwright/test'\n\nit('preview visual', (): void => {})",
      ["Start the test title"],
    ],
    [
      "src/styles/missing.css",
      ".one {\n  color: red;\n}\n.two {\n  color: blue;\n}",
      ["Separate sibling CSS"],
    ],
    [
      "src/styles/valid.css",
      ".one {\n  color: red;\n}\n\n.two {\n  color: blue;\n}",
      [],
    ],
    ["src/types.ts", "export interface Product { name: string }", []],
    [
      "src/valid.ts",
      "import currency from 'library'\n\nconst unit = currency\n\n/** Display the price. */\nexport function price(): string { return unit }",
      [],
    ],
    [
      "tests/title.test.mjs",
      "import { it } from 'node:test'\n\nit('should show the preview', () => {})",
      [],
    ],
    [
      "src/inline.ts",
      "export const price = (): number => 1\n\nexport const cents = 100",
      ["Place module constants"],
    ],
    [
      "src/styles/comment.css",
      ".one {\n  /* Preserve the supplier color. */\n  color: red;\n}\n.two {\n  color: blue;\n}",
      ["Separate sibling CSS"],
    ],
    [
      "src/styles/media.css",
      "@media (width < 680px) {\n  .one {\n    color: red;\n  }\n  .two {\n    color: blue;\n  }\n}",
      ["Separate sibling CSS"],
    ],
    [
      "src/callback.ts",
      "export const names = ['x'].map((name) => name.trim())",
      ["Declare the TypeScript callback"],
    ],
    [
      "src/typed-callback.ts",
      "export const names = ['x'].map((name): string => name.trim())",
      [],
    ],
    [
      "src/props.tsx",
      "export function Swatch({color}: {color: string}): string { return color }",
      ["Move this declaration"],
    ],
    [
      "src/late.ts",
      "export const active = true\n\nimport { price } from './price.ts'\n\nexport { price }",
      ["Place imports at"],
    ],
    [
      "src/store.types.ts",
      "export interface Product { name: string }\n\nexport function price(): number {return 1}",
      ["Keep runtime code"],
    ],
    [
      "src/view.types.ts",
      "import type { Product } from './types.ts'\n\nexport type { Product }",
      [],
    ],
    [
      "tests/indirect.test.mjs",
      "import { it } from 'node:test'\n\nconst title = 'review visual'\n\nit(title, () => {})",
      ["Start the test title"],
    ],
    [
      "tests/conditional.spec.ts",
      "import {test as it} from '@playwright/test'\n\nit.skip(true, 'needs a different browser')",
      [],
    ],
    [
      "tests/template.test.mjs",
      "import { it } from 'node:test'\n\nconst field = 'sku'\n\nit(`should map ${field}`, () => {})",
      [],
    ],
    [
      "src/styles/documented.css",
      ".a { color: red; }\n\n/* Definition for b */\n.b { color: blue; }\n.c { color: white; }",
      ["Separate sibling CSS"],
    ],
    [
      "src/styles/documented-valid.css",
      ".a { color: red; }\n\n/* Definition for b */\n.b { color: blue; }\n\n.c { color: white; }",
      [],
    ],
    [
      "src/styles/repeated.css",
      ".a { color: red; }\n\n.a { color: red; }\n.b { color: blue; }",
      ["Separate sibling CSS"],
    ],
    [
      "src/styles/imports.css",
      '@import "./a.css";\n@import "./b.css";\n\n.a { color: blue; }',
      [],
    ],
  ]
  for (const [path, code] of cases) {
    const file = join(root, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, `${code}\n`)
  }
  const cli = fileURLToPath(import.meta.resolve("@biomejs/biome/bin/biome"))
  const run = spawnSync(
    process.execPath,
    [
      cli,
      "lint",
      "--reporter=json",
      "--diagnostic-level=error",
      "--max-diagnostics=none",
      "src",
      "tests",
    ],
    { cwd: root, encoding: "utf8" },
  )
  equal(run.status, 1, run.stderr)
  if (!run.stdout) throw Error(run.stderr)
  const { diagnostics } = JSON.parse(run.stdout)
  for (const [path, , expected] of cases) {
    const messages = diagnostics
      .filter(
        (entry) => relative(root, resolve(root, entry.location.path)) === path,
      )
      .map((entry) =>
        entry.category === "plugin"
          ? entry.message
          : entry.category.split("/").at(-1),
      )
    equal(messages.length, expected.length, `${path}: ${messages.join(", ")}`)
    for (const prefix of expected) {
      ok(
        messages.some((message) => message.startsWith(prefix)),
        path,
      )
    }
  }
})
