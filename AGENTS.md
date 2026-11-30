# Code conventions

- In each module, group imports first, then module constants, then functions. Leave a blank line between groups, between functions, and between type declarations. Keep related constants together. Keep initialization dependencies in mind when moving declarations.
- Give TypeScript functions explicit return types, including React components, event handlers and async helpers. Use the owning area's `types.ts` or a descriptive `*.types.ts` for type aliases, interfaces and component props. Import types with `import type`.
- Use named imports and exports for project modules. Import the specific members needed from a library. A third-party default import is appropriate when its API calls for it. If a tool requires a default export in its configuration entry point, document the tool requirement with a local Biome suppression. Use named imports for types as well.
- Write behavior tests as `it("should <verb> …", …)`. Import `it` from `node:test`. With Playwright, import `test as it` and use the same runner instance for fixture configuration.
- Keep styles in the owning stylesheet under `src/styles/`, with its responsive rules nearby. Keep stylesheet imports in cascade order in `src/style.css`. Separate sibling style blocks with a blank line, including inside media queries.
- Run `pnpm run lint` to check these conventions. Custom Biome plugins live in `scripts/biome/`, with positive and negative cases in `tests/unit/conventions.test.mjs`. Run the unit suite after changing a rule or upgrading Biome.
