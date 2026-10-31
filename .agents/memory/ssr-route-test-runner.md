---
name: SSR route-test runner
description: Run source-level React route tests in this workspace when components import CSS.
---

For source-level React SSR tests that import components with CSS imports, bundle the test entry points with the workspace's existing esbuild, automatic React JSX runtime, and an empty CSS loader, then run the bundles with Node's test runner. Add `--loader:.png=file` when imported image assets are present. Write generated bundles under `/tmp`; prefer static asset imports over `new URL(relative, import.meta.url)` in this CommonJS test harness.

**Why:** Direct `tsx --test` cannot load the imported stylesheet, while esbuild's default classic JSX transform leaves routed components without a `React` binding. CommonJS SSR bundles also lack a usable `import.meta.url` base for relative image URLs. Bundling with automatic JSX and explicit CSS/image loaders avoids test-only failures without changing app runtime or adding dependencies.

**How to apply:** Use this only for SSR tests that render components importing CSS or image assets. Keep `pnpm` typecheck and Vite build as separate checks; this test harness does not replace them.
