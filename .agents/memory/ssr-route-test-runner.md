---
name: SSR route-test runner
description: Run source-level React route tests in this workspace when components import CSS.
---

For source-level React SSR tests that import components with CSS imports, first verify that an esbuild executable is installed. If available, bundle test entry points with automatic React JSX runtime and an empty CSS loader, then run the bundles with Node's test runner. Add `--loader:.png=file` when imported image assets are present. Write generated bundles under `/tmp`; prefer static asset imports over `new URL(relative, import.meta.url)` in this CommonJS test harness. If esbuild is unavailable, do not install a dependency just for a focused check; report the runner limitation and use available static checks.

**Why:** Direct `tsx --test` cannot load the imported stylesheet, while esbuild's default classic JSX transform leaves routed components without a `React` binding. CommonJS SSR bundles also lack a usable `import.meta.url` base for relative image URLs. The workspace may not currently expose an esbuild executable despite this runner pattern, so checking availability first avoids treating a tooling gap as a code failure.

**How to apply:** Use this only for SSR tests that render components importing CSS or image assets. Keep `pnpm` typecheck and Vite build as separate checks; this test harness does not replace them.
