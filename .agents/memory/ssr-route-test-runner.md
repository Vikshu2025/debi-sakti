---
name: SSR route-test runner
description: Run source-level React route tests in this workspace when components import CSS.
---

For source-level React SSR tests that import components with CSS imports, bundle the test entry points with the workspace's existing esbuild, automatic React JSX runtime, and an empty CSS loader, then run the bundles with Node's test runner. Write generated bundles under `/tmp`.

**Why:** Direct `tsx --test` cannot load the imported stylesheet, while esbuild's default classic JSX transform leaves routed components without a `React` binding. Bundling as CommonJS with automatic JSX and CSS mapped to empty avoids both test-only failures without changing app code or adding dependencies.

**How to apply:** Use this only for SSR tests that render components importing CSS. Keep `pnpm` typecheck and Vite build as separate checks; this test harness does not replace them.
