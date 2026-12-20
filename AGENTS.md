# UIDeck Agent Instructions

- Read `docs/PROJECT_BRIEF.md`, `docs/DESIGN_CONTEXT.md`, and `docs/ARCHITECTURE.md` before designing or implementing features.
- Before using `ui-sdk` (`@ui-sdk/react` / `@ui-sdk/core`), follow the `ui-sdk` skill if it's installed, and read `apps/web/node_modules/@ui-sdk/react/docs/llms.txt` (relative to `apps/web`: `node_modules/@ui-sdk/react/docs/llms.txt`). To build a new component, also search `apps/web/node_modules/@ui-sdk/react/docs/core.md` by heading, and read `rendering.md` next to it.
- Before writing or refactoring HTML/CSS or client-side DOM/UI code, follow the `modern-web-guidance` skill when available.
- **Testing preference:** Do NOT create unit tests (`*.test.ts` / Vitest specs) while building features. Verify with `typecheck`, `lint`, and `build`; E2E testing (`e2e.com`) will be run at the end.

End-to-end tests use e2e; read .agents/skills/e2e/SKILL.md before writing or running one.
